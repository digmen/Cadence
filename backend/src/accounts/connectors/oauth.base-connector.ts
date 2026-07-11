import { Logger } from '@nestjs/common';
import type { Platform } from '@prisma/client';
import type {
  OAuthTokens,
  PublishPayload,
  PublishResult,
  SocialConnector,
} from './social-connector.interface';

export interface OAuthConnectorConfig {
  platform: Platform;
  authorizeUrl: string;
  tokenUrl: string;
  scopes: string[];
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  /** Some platforms name the client id differently (e.g. TikTok uses `client_key`). */
  clientIdParam?: string;
  /** X (Twitter) requires PKCE. */
  usePkce?: boolean;
  /** Extra params appended to the authorize URL (e.g. Google's access_type=offline). */
  extraAuthParams?: Record<string, string>;
  scopeSeparator?: string;
}

/**
 * Config-driven OAuth 2.0 connector. Handles the authorize→callback→token flow generically so a
 * platform "lights up" the moment its client id/secret are set in .env. Publishing is
 * platform-specific and requires app review, so it throws a clear message until implemented
 * (Bluesky is the fully-working reference connector).
 */
export class GenericOAuthConnector implements SocialConnector {
  readonly platform: Platform;
  protected readonly logger: Logger;
  protected readonly cfg: OAuthConnectorConfig;

  constructor(cfg: OAuthConnectorConfig) {
    this.cfg = cfg;
    this.platform = cfg.platform;
    this.logger = new Logger(`OAuth:${cfg.platform}`);
  }

  isConfigured(): boolean {
    return Boolean(this.cfg.clientId && this.cfg.clientSecret);
  }

  get usesPkce(): boolean {
    return Boolean(this.cfg.usePkce);
  }

  getAuthorizationUrl(state: string, codeChallenge?: string): string {
    const idParam = this.cfg.clientIdParam ?? 'client_id';
    const params = new URLSearchParams({
      response_type: 'code',
      [idParam]: this.cfg.clientId,
      redirect_uri: this.cfg.redirectUri,
      scope: this.cfg.scopes.join(this.cfg.scopeSeparator ?? ' '),
      state,
      ...(this.cfg.extraAuthParams ?? {}),
    });
    if (this.cfg.usePkce && codeChallenge) {
      params.set('code_challenge', codeChallenge);
      params.set('code_challenge_method', 'S256');
    }
    return `${this.cfg.authorizeUrl}?${params.toString()}`;
  }

  async exchangeCode(code: string, codeVerifier?: string): Promise<OAuthTokens> {
    const idParam = this.cfg.clientIdParam ?? 'client_id';
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.cfg.redirectUri,
      [idParam]: this.cfg.clientId,
      client_secret: this.cfg.clientSecret,
    });
    if (this.cfg.usePkce && codeVerifier) body.set('code_verifier', codeVerifier);

    const res = await fetch(this.cfg.tokenUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        accept: 'application/json',
      },
      body: body.toString(),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`${this.platform} token exchange failed (${res.status}): ${text}`);
    }
    const json = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
    };
    const identity = await this.fetchIdentity(json.access_token).catch(() => ({
      externalAccountId: `${this.platform}-account`,
      displayName: this.platform,
    }));
    return {
      externalAccountId: identity.externalAccountId,
      displayName: identity.displayName,
      accessToken: json.access_token,
      refreshToken: json.refresh_token,
      expiresAt: json.expires_in ? new Date(Date.now() + json.expires_in * 1000) : undefined,
      scopes: this.cfg.scopes,
    };
  }

  /** Override to fetch the connected account's id/handle. Default is a placeholder identity. */
  protected async fetchIdentity(
    _accessToken: string,
  ): Promise<{ externalAccountId: string; displayName?: string }> {
    return { externalAccountId: `${this.platform}-account`, displayName: this.platform };
  }

  async publish(_tokens: OAuthTokens, _payload: PublishPayload): Promise<PublishResult> {
    throw new Error(
      `Publishing to ${this.platform} isn't enabled yet. The account can be authorized via OAuth, ` +
        `but posting requires a reviewed platform app. Bluesky is fully supported today.`,
    );
  }
}
