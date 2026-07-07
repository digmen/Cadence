import { Injectable } from '@nestjs/common';
import type { Platform } from '@prisma/client';
import { PLATFORM_IDS } from '../../common/platforms';
import type { SocialConnector } from './social-connector.interface';
import { StubConnector } from './stub.connector';
import { BlueskyConnector } from './bluesky.connector';

/** Official documentation entry points for each platform's publishing API. */
const DOCS: Record<Platform, string> = {
  instagram: 'https://developers.facebook.com/docs/instagram-platform',
  x: 'https://developer.x.com/en/docs/x-api',
  linkedin: 'https://learn.microsoft.com/en-us/linkedin/marketing/',
  tiktok: 'https://developers.tiktok.com/doc/content-posting-api-get-started',
  youtube: 'https://developers.google.com/youtube/v3',
  facebook: 'https://developers.facebook.com/docs/graph-api',
  threads: 'https://developers.facebook.com/docs/threads',
  bluesky: 'https://docs.bsky.app/',
};

@Injectable()
export class ConnectorRegistry {
  private readonly connectors = new Map<Platform, SocialConnector>();

  constructor() {
    // Register a stub for every known platform. Swap individual entries for real
    // implementations as they are built.
    for (const id of PLATFORM_IDS) {
      this.connectors.set(id, new StubConnector(id, DOCS[id]));
    }
    // Real implementations override the stubs:
    this.register(new BlueskyConnector());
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
