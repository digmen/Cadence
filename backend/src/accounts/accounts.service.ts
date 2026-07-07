import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Platform, SocialConnection } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CryptoService } from '../common/crypto/crypto.service';
import { ConnectorRegistry } from './connectors/connector.registry';
import { PLATFORMS } from '../common/platforms';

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
    return PLATFORMS.map((p) => ({
      id: p.id,
      label: p.label,
      connected: connected.has(p.id),
      configured: this.registry.get(p.id).isConfigured(),
    }));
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
  ): Promise<{ mode: 'oauth'; authorizationUrl: string } | { mode: 'demo'; connection: SafeConnection }> {
    const connector = this.registry.get(platform);
    if (connector.isConfigured()) {
      const state = `${userId}:${randomUUID()}`;
      return { mode: 'oauth', authorizationUrl: connector.getAuthorizationUrl(state) };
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
