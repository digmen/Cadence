import type { Platform } from '@prisma/client';
import type {
  OAuthTokens,
  PublishPayload,
  PublishResult,
  SocialConnector,
} from './social-connector.interface';

/**
 * Reference/stub connector used for every platform until a real one is written.
 * It is NOT configured (no credentials), so the accounts flow falls back to a clearly-labelled
 * demo connection. Replace per-platform by implementing SocialConnector (see the Bluesky
 * connector for a full example).
 */
export class StubConnector implements SocialConnector {
  constructor(
    readonly platform: Platform,
    private readonly docsUrl: string,
  ) {}

  isConfigured(): boolean {
    return false;
  }

  getAuthorizationUrl(state: string): string {
    // A real connector returns the provider consent URL. We point at the docs to make the
    // stub obvious and give the implementer the reference.
    return `${this.docsUrl}#state=${encodeURIComponent(state)}`;
  }

  exchangeCode(_code: string): Promise<OAuthTokens> {
    return Promise.reject(
      new Error(`${this.platform} connector is not implemented yet. See ${this.docsUrl}`),
    );
  }

  publish(_tokens: OAuthTokens, _payload: PublishPayload): Promise<PublishResult> {
    return Promise.reject(
      new Error(`${this.platform} publishing is not implemented yet. See ${this.docsUrl}`),
    );
  }
}
