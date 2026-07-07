import { Logger } from '@nestjs/common';
import type { Platform } from '@prisma/client';
import type {
  OAuthTokens,
  PublishPayload,
  PublishResult,
  SocialConnector,
} from './social-connector.interface';

const PDS = 'https://bsky.social';
const MAX_GRAPHEMES = 300;

interface SessionResponse {
  did: string;
  handle: string;
  accessJwt: string;
  refreshJwt: string;
}
interface CreateRecordResponse {
  uri: string; // at://did/app.bsky.feed.post/{rkey}
  cid: string;
}

/**
 * Real Bluesky connector (AT Protocol). Auth is via handle + app password (not OAuth):
 * Settings → App Passwords on bsky.app. Publishes text posts to app.bsky.feed.post.
 */
export class BlueskyConnector implements SocialConnector {
  readonly platform: Platform = 'bluesky';
  private readonly logger = new Logger(BlueskyConnector.name);

  isConfigured(): boolean {
    return true; // no server-side app credentials needed
  }

  getAuthorizationUrl(): string {
    throw new Error('Bluesky uses app-password auth, not OAuth redirects.');
  }
  exchangeCode(): Promise<OAuthTokens> {
    throw new Error('Bluesky uses app-password auth, not OAuth code exchange.');
  }

  private async xrpc<T>(method: string, body: unknown, bearer: string): Promise<T> {
    const res = await fetch(`${PDS}/xrpc/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${bearer}` },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      const err = new Error(`Bluesky ${method} failed (${res.status}): ${text}`);
      (err as Error & { status?: number }).status = res.status;
      throw err;
    }
    return (await res.json()) as T;
  }

  /** Create a session (login) with an identifier (handle/email) + app password. */
  async connectWithPassword(identifier: string, appPassword: string): Promise<OAuthTokens> {
    const res = await fetch(`${PDS}/xrpc/com.atproto.server.createSession`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: identifier.replace(/^@/, ''), password: appPassword }),
    });
    if (!res.ok) {
      throw new Error('Invalid Bluesky handle or app password.');
    }
    const s = (await res.json()) as SessionResponse;
    return {
      externalAccountId: s.did,
      displayName: s.handle,
      accessToken: s.accessJwt,
      refreshToken: s.refreshJwt,
    };
  }

  private async refresh(refreshJwt: string): Promise<{ accessJwt: string; refreshJwt: string }> {
    const res = await fetch(`${PDS}/xrpc/com.atproto.server.refreshSession`, {
      method: 'POST',
      headers: { authorization: `Bearer ${refreshJwt}` },
    });
    if (!res.ok) throw new Error('Bluesky session expired — please reconnect the account.');
    const s = (await res.json()) as SessionResponse;
    return { accessJwt: s.accessJwt, refreshJwt: s.refreshJwt };
  }

  async publish(tokens: OAuthTokens, payload: PublishPayload): Promise<PublishResult> {
    const text = payload.content.slice(0, MAX_GRAPHEMES);
    const did = tokens.externalAccountId;
    const handle = (tokens.displayName ?? '').replace(/^@/, '');
    const record = {
      $type: 'app.bsky.feed.post',
      text,
      createdAt: new Date().toISOString(),
      langs: ['en'],
    };
    const body = { repo: did, collection: 'app.bsky.feed.post', record };

    let accessToken = tokens.accessToken;
    let updatedTokens: PublishResult['updatedTokens'];

    let result: CreateRecordResponse;
    try {
      result = await this.xrpc<CreateRecordResponse>('com.atproto.repo.createRecord', body, accessToken);
    } catch (err) {
      const status = (err as Error & { status?: number }).status;
      if (status === 401 && tokens.refreshToken) {
        this.logger.log('Bluesky access token expired — refreshing session');
        const refreshed = await this.refresh(tokens.refreshToken);
        accessToken = refreshed.accessJwt;
        updatedTokens = { accessToken: refreshed.accessJwt, refreshToken: refreshed.refreshJwt };
        result = await this.xrpc<CreateRecordResponse>('com.atproto.repo.createRecord', body, accessToken);
      } else {
        throw err;
      }
    }

    const rkey = result.uri.split('/').pop();
    const externalUrl = handle ? `https://bsky.app/profile/${handle}/post/${rkey}` : undefined;
    return { externalId: result.cid, externalUrl, updatedTokens };
  }
}
