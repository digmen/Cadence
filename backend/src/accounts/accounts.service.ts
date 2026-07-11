import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Platform, SocialConnection } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CryptoService } from '../common/crypto/crypto.service';
import { RedisService } from '../redis/redis.service';
import { ConnectorRegistry } from './connectors/connector.registry';
import { GenericOAuthConnector } from './connectors/oauth.base-connector';
import type { OAuthTokens } from './connectors/social-connector.interface';
import { PLATFORMS } from '../common/platforms';

const OAUTH_STATE_TTL = 600; // seconds
const base64url = (b: Buffer) => b.toString('base64url');

export interface SafeConnection {
  id: string;
  platform: Platform;
  displayName: string | null;
  externalAccountId: string;
  demo: boolean;
  expiresAt: Date | null;
  createdAt: Date;
}

const DEMO_EXTERNAL_ID = 'demo';

@Injectable()
export class AccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly registry: ConnectorRegistry,
    private readonly redis: RedisService,
  ) {}

  private toSafe(c: SocialConnection): SafeConnection {
    return {
      id: c.id,
      platform: c.platform,
      displayName: c.displayName,
      externalAccountId: c.externalAccountId,
      demo: c.externalAccountId === DEMO_EXTERNAL_ID,
      expiresAt: c.expiresAt,
      createdAt: c.createdAt,
    };
  }

  async list(userId: string): Promise<SafeConnection[]> {
    const rows = await this.prisma.socialConnection.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => this.toSafe(r));
  }

  /** Platform catalog annotated with connected + configured state for the dashboard. */
  async available(userId: string) {
    const connections = await this.prisma.socialConnection.findMany({
      where: { userId },
      select: { platform: true },
    });
    const connected = new Set(connections.map((c) => c.platform));
    return PLATFORMS.map((p) => {
      const connector = this.registry.get(p.id);
      const mode: 'credentials' | 'oauth' | 'demo' =
        typeof connector.connectWithPassword === 'function'
          ? 'credentials'
          : connector.isConfigured()
            ? 'oauth'
            : 'demo';
      return {
        id: p.id,
        label: p.label,
        connected: connected.has(p.id),
        configured: connector.isConfigured(),
        mode,
      };
    });
  }

  /**
   * Connect an account. If the platform connector has real credentials, return the OAuth
   * authorization URL to redirect to. Otherwise create a clearly-labelled demo connection so
   * the CRM flow (persist encrypted token → list → disconnect) works end to end.
   */
  async connect(
    userId: string,
    platform: Platform,
    displayName?: string,
  ): Promise<
    | { mode: 'oauth'; authorizationUrl: string }
    | { mode: 'credentials'; platform: Platform }
    | { mode: 'demo'; connection: SafeConnection }
  > {
    const connector = this.registry.get(platform);
    // Password-auth connectors (e.g. Bluesky) are connected via their own credentials endpoint.
    if (typeof connector.connectWithPassword === 'function') {
      return { mode: 'credentials', platform };
    }
    if (connector.isConfigured()) {
      const authorizationUrl = await this.startOAuth(userId, platform);
      return { mode: 'oauth', authorizationUrl };
    }

    const accessTokenEncrypted = this.crypto.encrypt(`demo-token-${randomUUID()}`);
    const connection = await this.prisma.socialConnection.upsert({
      where: {
        userId_platform_externalAccountId: {
          userId,
          platform,
          externalAccountId: DEMO_EXTERNAL_ID,
        },
      },
      update: { displayName: displayName ?? 'Demo account', accessTokenEncrypted },
      create: {
        userId,
        platform,
        externalAccountId: DEMO_EXTERNAL_ID,
        displayName: displayName ?? 'Demo account',
        accessTokenEncrypted,
        scopes: [],
      },
    });
    return { mode: 'demo', connection: this.toSafe(connection) };
  }

  /**
   * Begin an OAuth connect: persist state (and a PKCE verifier where required) in Redis, then
   * return the platform's authorization URL for the browser to redirect to.
   */
  async startOAuth(userId: string, platform: Platform): Promise<string> {
    const connector = this.registry.get(platform);
    if (!(connector instanceof GenericOAuthConnector)) {
      throw new BadRequestException(`${platform} does not use OAuth.`);
    }
    const state = randomUUID();
    let codeChallenge: string | undefined;
    let codeVerifier: string | undefined;
    if (connector.usesPkce) {
      codeVerifier = base64url(randomBytes(48));
      codeChallenge = base64url(createHash('sha256').update(codeVerifier).digest());
    }
    await this.redis.setJson(`oauth:state:${state}`, { userId, platform, codeVerifier }, OAUTH_STATE_TTL);
    return connector.getAuthorizationUrl(state, codeChallenge);
  }

  /** Complete an OAuth connect from the provider callback. Returns the owning user id. */
  async handleOAuthCallback(platform: Platform, code: string, state: string): Promise<{ userId: string }> {
    const key = `oauth:state:${state}`;
    const saved = await this.redis.getJson<{ userId: string; platform: Platform; codeVerifier?: string }>(key);
    if (!saved || saved.platform !== platform) {
      throw new BadRequestException('Invalid or expired OAuth state.');
    }
    await this.redis.del(key);

    const connector = this.registry.get(platform);
    if (!(connector instanceof GenericOAuthConnector)) {
      throw new BadRequestException(`${platform} does not use OAuth.`);
    }
    const tokens = await connector.exchangeCode(code, saved.codeVerifier);

    await this.prisma.socialConnection.upsert({
      where: {
        userId_platform_externalAccountId: {
          userId: saved.userId,
          platform,
          externalAccountId: tokens.externalAccountId,
        },
      },
      update: {
        displayName: tokens.displayName ?? platform,
        accessTokenEncrypted: this.crypto.encrypt(tokens.accessToken),
        refreshTokenEncrypted: tokens.refreshToken ? this.crypto.encrypt(tokens.refreshToken) : null,
        expiresAt: tokens.expiresAt ?? null,
        scopes: tokens.scopes ?? [],
      },
      create: {
        userId: saved.userId,
        platform,
        externalAccountId: tokens.externalAccountId,
        displayName: tokens.displayName ?? platform,
        accessTokenEncrypted: this.crypto.encrypt(tokens.accessToken),
        refreshTokenEncrypted: tokens.refreshToken ? this.crypto.encrypt(tokens.refreshToken) : null,
        expiresAt: tokens.expiresAt ?? null,
        scopes: tokens.scopes ?? [],
      },
    });
    return { userId: saved.userId };
  }

  /** Connect a real Bluesky account via handle + app password (AT Protocol). */
  async connectBluesky(userId: string, identifier: string, appPassword: string): Promise<SafeConnection> {
    const connector = this.registry.get('bluesky');
    if (!connector.connectWithPassword) {
      throw new BadRequestException('Bluesky connector is unavailable.');
    }
    let tokens: OAuthTokens;
    try {
      tokens = await connector.connectWithPassword(identifier, appPassword);
    } catch (err) {
      throw new UnauthorizedException((err as Error).message || 'Bluesky authentication failed.');
    }
    const displayName = tokens.displayName ? `@${tokens.displayName}` : null;
    const connection = await this.prisma.socialConnection.upsert({
      where: {
        userId_platform_externalAccountId: {
          userId,
          platform: 'bluesky',
          externalAccountId: tokens.externalAccountId,
        },
      },
      update: {
        displayName,
        accessTokenEncrypted: this.crypto.encrypt(tokens.accessToken),
        refreshTokenEncrypted: tokens.refreshToken ? this.crypto.encrypt(tokens.refreshToken) : null,
      },
      create: {
        userId,
        platform: 'bluesky',
        externalAccountId: tokens.externalAccountId,
        displayName,
        accessTokenEncrypted: this.crypto.encrypt(tokens.accessToken),
        refreshTokenEncrypted: tokens.refreshToken ? this.crypto.encrypt(tokens.refreshToken) : null,
        scopes: [],
      },
    });
    return this.toSafe(connection);
  }

  /** Load a connection and decrypt its tokens for publishing. Scoped to the owner. */
  async getPublishContext(
    userId: string,
    connectionId: string,
  ): Promise<{ platform: Platform; tokens: OAuthTokens }> {
    const conn = await this.prisma.socialConnection.findFirst({ where: { id: connectionId, userId } });
    if (!conn) throw new NotFoundException('Connection not found');
    return {
      platform: conn.platform,
      tokens: {
        externalAccountId: conn.externalAccountId,
        displayName: conn.displayName ?? undefined,
        accessToken: this.crypto.decrypt(conn.accessTokenEncrypted),
        refreshToken: conn.refreshTokenEncrypted ? this.crypto.decrypt(conn.refreshTokenEncrypted) : undefined,
      },
    };
  }

  /** Persist tokens a connector rotated while publishing (re-encrypted). */
  async persistRotatedTokens(
    connectionId: string,
    updated: { accessToken?: string; refreshToken?: string },
  ): Promise<void> {
    const data: { accessTokenEncrypted?: string; refreshTokenEncrypted?: string } = {};
    if (updated.accessToken) data.accessTokenEncrypted = this.crypto.encrypt(updated.accessToken);
    if (updated.refreshToken) data.refreshTokenEncrypted = this.crypto.encrypt(updated.refreshToken);
    if (Object.keys(data).length > 0) {
      await this.prisma.socialConnection.update({ where: { id: connectionId }, data });
    }
  }

  async disconnect(userId: string, id: string): Promise<void> {
    const { count } = await this.prisma.socialConnection.deleteMany({ where: { id, userId } });
    if (count === 0) throw new NotFoundException('Connection not found');
  }

  /** Internal: decrypt an account's access token for publishing. */
  async getAccessToken(userId: string, id: string): Promise<string> {
    const conn = await this.prisma.socialConnection.findFirst({ where: { id, userId } });
    if (!conn) throw new NotFoundException('Connection not found');
    return this.crypto.decrypt(conn.accessTokenEncrypted);
  }
}
