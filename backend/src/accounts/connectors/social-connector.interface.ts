import type { Platform } from '@prisma/client';

export interface OAuthTokens {
  externalAccountId: string;
  displayName?: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  scopes?: string[];
}

export interface PublishPayload {
  content: string;
  mediaUrls?: string[];
}

/**
 * Contract every platform integration implements. Real connectors wrap the platform's
 * OAuth + publishing APIs; see .claude/skills/add-social-connector for docs and steps.
 */
export interface SocialConnector {
  readonly platform: Platform;

  /** Whether real credentials are configured for this platform. */
  isConfigured(): boolean;

  /** Build the OAuth consent URL the user is redirected to. */
  getAuthorizationUrl(state: string): string;

  /** Exchange an OAuth code for tokens + account identity. */
  exchangeCode(code: string): Promise<OAuthTokens>;

  /** Publish content to the connected account. */
  publish(tokens: OAuthTokens, payload: PublishPayload): Promise<{ externalId: string }>;
}
