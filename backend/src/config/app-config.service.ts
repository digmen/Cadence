import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './env.schema';

/**
 * Thin typed wrapper over ConfigService so the rest of the app reads strongly-typed config
 * instead of loose string lookups.
 */
@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  get<K extends keyof Env>(key: K): Env[K] {
    return this.config.get(key, { infer: true });
  }

  get isProd(): boolean {
    return this.get('NODE_ENV') === 'production';
  }

  get googleEnabled(): boolean {
    return !!this.get('GOOGLE_CLIENT_ID') && !!this.get('GOOGLE_CLIENT_SECRET');
  }

  get githubEnabled(): boolean {
    return !!this.get('GITHUB_CLIENT_ID') && !!this.get('GITHUB_CLIENT_SECRET');
  }

  get facebookEnabled(): boolean {
    return !!this.get('FACEBOOK_CLIENT_ID') && !!this.get('FACEBOOK_CLIENT_SECRET');
  }
}
