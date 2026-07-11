import type { Platform } from '@prisma/client';

export interface OAuthTokens {
  externalAccountId: string;
  displayName?: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  scopes?: string[];
}

export interface PublishMedia {
  data: Buffer;
  mimeType: string;
  altText?: string;
  kind: 'image' | 'video';
}

export interface PublishPayload {
  content: string;
  /** Attached media (image now; video is a follow-up). */
  media?: PublishMedia[];
  mediaUrls?: string[];
}

export interface PublishResult {
  externalId: string;
  externalUrl?: string;
  /** If the connector rotated/refreshed tokens while publishing, the caller should persist these. */
  updatedTokens?: Partial<Pick<OAuthTokens, 'accessToken' | 'refreshToken'>>;
}

/**
 * Contract every platform integration implements. Real connectors wrap the platform's
 * OAuth (or app-password) + publishing APIs — see the Bluesky connector for a full example.
 */
export interface SocialConnector {
  readonly platform: Platform;

  /** Whether real credentials are configured for this platform. */
  isConfigured(): boolean;

  /** Build the OAuth consent URL the user is redirected to (OAuth connectors). */
  getAuthorizationUrl(state: string): string;

  /** Exchange an OAuth code for tokens + account identity (OAuth connectors). */
  exchangeCode(code: string): Promise<OAuthTokens>;

  /** Connect using an identifier + app password (non-OAuth connectors, e.g. Bluesky). */
  connectWithPassword?(identifier: string, password: string): Promise<OAuthTokens>;

  /** Publish content to the connected account. */
  publish(tokens: OAuthTokens, payload: PublishPayload): Promise<PublishResult>;
}
