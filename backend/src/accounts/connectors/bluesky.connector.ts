import { Logger } from '@nestjs/common';
import type { Platform } from '@prisma/client';
import type {
  OAuthTokens,
  PublishMedia,
  PublishPayload,
  PublishResult,
  SocialConnector,
} from './social-connector.interface';

const PDS = 'https://bsky.social';
const MAX_GRAPHEMES = 300;
const MAX_IMAGES = 4;

/** A Bluesky blob reference returned by uploadBlob. */
interface BlobRef {
  $type: 'blob';
  ref: { $link: string };
  mimeType: string;
  size: number;
}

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

  /** Build a rich error from a failed XRPC response, capturing HTTP status + AT-Proto error name. */
  private async fail(method: string, res: Response): Promise<never> {
    const text = await res.text().catch(() => '');
    let atpError: string | undefined;
    try {
      atpError = (JSON.parse(text) as { error?: string }).error;
    } catch {
      /* non-JSON body */
    }
    const err = new Error(`Bluesky ${method} failed (${res.status}): ${text}`) as Error & {
      status?: number;
      atpError?: string;
    };
    err.status = res.status;
    err.atpError = atpError;
    throw err;
  }

  /** True when Bluesky says the access token is no longer valid. It signals this as an */
  /** `ExpiredToken` / `InvalidToken` error — often with HTTP 400, NOT 401 — so we must check both. */
  private isExpiredToken(err: unknown): boolean {
    const e = err as { status?: number; atpError?: string };
    return e.status === 401 || e.atpError === 'ExpiredToken' || e.atpError === 'InvalidToken';
  }

  private async xrpc<T>(method: string, body: unknown, bearer: string): Promise<T> {
    const res = await fetch(`${PDS}/xrpc/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${bearer}` },
      body: JSON.stringify(body),
    });
    if (!res.ok) await this.fail(method, res);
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

  /** Upload a raw media blob (image) and return its blob reference. */
  private async uploadBlob(data: Buffer, mimeType: string, bearer: string): Promise<BlobRef> {
    const res = await fetch(`${PDS}/xrpc/com.atproto.repo.uploadBlob`, {
      method: 'POST',
      headers: { 'content-type': mimeType, authorization: `Bearer ${bearer}` },
      body: new Uint8Array(data),
    });
    if (!res.ok) await this.fail('com.atproto.repo.uploadBlob', res);
    const json = (await res.json()) as { blob: BlobRef };
    return json.blob;
  }

  /** Build an app.bsky.embed.images embed from image media (max 4). Returns undefined if none. */
  private async buildImageEmbed(media: PublishMedia[] | undefined, bearer: string) {
    const images = (media ?? []).filter((m) => m.kind === 'image').slice(0, MAX_IMAGES);
    if (images.length === 0) return undefined;
    const uploaded = [];
    for (const img of images) {
      const blob = await this.uploadBlob(img.data, img.mimeType, bearer);
      uploaded.push({ alt: img.altText ?? '', image: blob });
    }
    return { $type: 'app.bsky.embed.images', images: uploaded };
  }

  async publish(tokens: OAuthTokens, payload: PublishPayload): Promise<PublishResult> {
    const text = payload.content.slice(0, MAX_GRAPHEMES);
    const did = tokens.externalAccountId;
    const handle = (tokens.displayName ?? '').replace(/^@/, '');

    // One publish attempt with a given access token: upload blobs, then create the post record.
    const attempt = async (accessToken: string): Promise<CreateRecordResponse> => {
      const embed = await this.buildImageEmbed(payload.media, accessToken);
      const record: Record<string, unknown> = {
        $type: 'app.bsky.feed.post',
        text,
        createdAt: new Date().toISOString(),
        langs: ['en'],
      };
      if (embed) record.embed = embed;
      const body = { repo: did, collection: 'app.bsky.feed.post', record };
      return this.xrpc<CreateRecordResponse>('com.atproto.repo.createRecord', body, accessToken);
    };

    let updatedTokens: PublishResult['updatedTokens'];
    let result: CreateRecordResponse;
    try {
      result = await attempt(tokens.accessToken);
    } catch (err) {
      // Bluesky reports an expired access token as `ExpiredToken` — frequently with HTTP 400, not
      // 401 — on both uploadBlob and createRecord. Refresh the session and retry once.
      if (this.isExpiredToken(err) && tokens.refreshToken) {
        this.logger.log('Bluesky access token expired — refreshing session');
        const refreshed = await this.refresh(tokens.refreshToken);
        updatedTokens = { accessToken: refreshed.accessJwt, refreshToken: refreshed.refreshJwt };
        result = await attempt(refreshed.accessJwt);
      } else {
        throw err;
      }
    }

    const rkey = result.uri.split('/').pop();
    const externalUrl = handle ? `https://bsky.app/profile/${handle}/post/${rkey}` : undefined;
    // Store the AT-URI as the external id — it's what app.bsky.feed.getPosts needs for metrics.
    return { externalId: result.uri, externalUrl, updatedTokens };
  }
}
