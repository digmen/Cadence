import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-facebook';
import { AppConfigService } from '../../config/app-config.service';
import { UsersService } from '../../users/users.service';

type Done = (err: Error | null, user?: unknown) => void;

@Injectable()
export class FacebookStrategy extends PassportStrategy(Strategy, 'facebook') {
  constructor(
    private readonly config: AppConfigService,
    private readonly users: UsersService,
  ) {
    super({
      clientID: config.get('FACEBOOK_CLIENT_ID') || 'unconfigured',
      clientSecret: config.get('FACEBOOK_CLIENT_SECRET') || 'unconfigured',
      callbackURL: `${config.get('API_BASE_URL')}/auth/facebook/callback`,
      profileFields: ['id', 'emails', 'name', 'displayName', 'picture.type(large)'],
      scope: ['email'],
    });
  }

  async validate(_at: string, _rt: string, profile: Profile, done: Done): Promise<void> {
    const email = profile.emails?.[0]?.value ?? `${profile.id}@facebook.local`;
    const user = await this.users.findOrCreateFromOAuth({
      provider: 'facebook',
      providerUserId: profile.id,
      email,
      name: profile.displayName,
      avatarUrl: profile.photos?.[0]?.value,
    });
    done(null, user);
  }
}
