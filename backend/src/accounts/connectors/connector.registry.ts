import { Injectable } from '@nestjs/common';
import type { Platform } from '@prisma/client';
import { PLATFORM_IDS } from '../../common/platforms';
import { AppConfigService } from '../../config/app-config.service';
import type { SocialConnector } from './social-connector.interface';
import { StubConnector } from './stub.connector';
import { BlueskyConnector } from './bluesky.connector';
import { GenericOAuthConnector, type OAuthConnectorConfig } from './oauth.base-connector';

/** Official documentation entry points for each platform's publishing API. */
const DOCS: Record<Platform, string> = {
  instagram: 'https://developers.facebook.com/docs/instagram-platform/content-publishing',
  x: 'https://developer.x.com/en/docs/x-api',
  linkedin: 'https://learn.microsoft.com/en-us/linkedin/marketing/',
  tiktok: 'https://developers.tiktok.com/doc/content-posting-api-get-started',
  youtube: 'https://developers.google.com/youtube/v3/guides/uploading_a_video',
  facebook: 'https://developers.facebook.com/docs/pages-api/posts',
  threads: 'https://developers.facebook.com/docs/threads',
  bluesky: 'https://docs.bsky.app/',
};

@Injectable()
export class ConnectorRegistry {
  private readonly connectors = new Map<Platform, SocialConnector>();

  constructor(private readonly config: AppConfigService) {
    // Register a stub for every known platform, then override with real implementations.
    for (const id of PLATFORM_IDS) {
      this.connectors.set(id, new StubConnector(id, DOCS[id]));
    }
    // Bluesky: fully real (app-password auth, text + images).
    this.register(new BlueskyConnector());
    // OAuth connectors: connect flow works as soon as keys are present in .env.
    for (const cfg of this.oauthConfigs()) {
      this.register(new GenericOAuthConnector(cfg));
    }
  }

  private redirectUri(platform: Platform): string {
    return `${this.config.get('OAUTH_REDIRECT_BASE')}/accounts/${platform}/callback`;
  }

  /** Per-platform OAuth endpoints/scopes. Client id/secret come from env (blank ⇒ stays demo). */
  private oauthConfigs(): OAuthConnectorConfig[] {
    const meta = { id: this.config.get('META_APP_ID'), secret: this.config.get('META_APP_SECRET') };
    return [
      {
        platform: 'x',
        authorizeUrl: 'https://twitter.com/i/oauth2/authorize',
        tokenUrl: 'https://api.twitter.com/2/oauth2/token',
        scopes: ['tweet.read', 'tweet.write', 'users.read', 'offline.access'],
        clientId: this.config.get('X_CLIENT_ID'),
        clientSecret: this.config.get('X_CLIENT_SECRET'),
        redirectUri: this.redirectUri('x'),
        usePkce: true,
      },
      {
        platform: 'youtube',
        authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenUrl: 'https://oauth2.googleapis.com/token',
        scopes: ['https://www.googleapis.com/auth/youtube.upload'],
        clientId: this.config.get('YOUTUBE_CLIENT_ID'),
        clientSecret: this.config.get('YOUTUBE_CLIENT_SECRET'),
        redirectUri: this.redirectUri('youtube'),
        extraAuthParams: { access_type: 'offline', prompt: 'consent' },
      },
      {
        platform: 'linkedin',
        authorizeUrl: 'https://www.linkedin.com/oauth/v2/authorization',
        tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
        scopes: ['openid', 'profile', 'w_member_social'],
        clientId: this.config.get('LINKEDIN_CLIENT_ID'),
        clientSecret: this.config.get('LINKEDIN_CLIENT_SECRET'),
        redirectUri: this.redirectUri('linkedin'),
      },
      {
        platform: 'tiktok',
        authorizeUrl: 'https://www.tiktok.com/v2/auth/authorize/',
        tokenUrl: 'https://open.tiktokapis.com/v2/oauth/token/',
        scopes: ['video.publish', 'video.upload'],
        clientId: this.config.get('TIKTOK_CLIENT_ID'),
        clientSecret: this.config.get('TIKTOK_CLIENT_SECRET'),
        redirectUri: this.redirectUri('tiktok'),
        clientIdParam: 'client_key',
        scopeSeparator: ',',
      },
      {
        platform: 'facebook',
        authorizeUrl: 'https://www.facebook.com/v21.0/dialog/oauth',
        tokenUrl: 'https://graph.facebook.com/v21.0/oauth/access_token',
        scopes: ['pages_manage_posts', 'pages_read_engagement', 'pages_show_list'],
        clientId: meta.id,
        clientSecret: meta.secret,
        redirectUri: this.redirectUri('facebook'),
      },
      {
        platform: 'instagram',
        authorizeUrl: 'https://www.facebook.com/v21.0/dialog/oauth',
        tokenUrl: 'https://graph.facebook.com/v21.0/oauth/access_token',
        scopes: ['instagram_basic', 'instagram_content_publish', 'pages_show_list'],
        clientId: meta.id,
        clientSecret: meta.secret,
        redirectUri: this.redirectUri('instagram'),
      },
      {
        platform: 'threads',
        authorizeUrl: 'https://threads.net/oauth/authorize',
        tokenUrl: 'https://graph.threads.net/oauth/access_token',
        scopes: ['threads_basic', 'threads_content_publish'],
        clientId: meta.id,
        clientSecret: meta.secret,
        redirectUri: this.redirectUri('threads'),
      },
    ];
  }

  get(platform: Platform): SocialConnector {
    const connector = this.connectors.get(platform);
    if (!connector) throw new Error(`No connector registered for platform: ${platform}`);
    return connector;
  }

  register(connector: SocialConnector): void {
    this.connectors.set(connector.platform, connector);
  }
}
