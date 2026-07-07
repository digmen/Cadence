import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile, VerifyCallback } from 'passport-google-oauth20';
import { AppConfigService } from '../../config/app-config.service';
import { UsersService } from '../../users/users.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    private readonly config: AppConfigService,
    private readonly users: UsersService,
  ) {
    super({
      // Fallbacks keep the constructor from throwing when the provider is unconfigured;
      // the route guard blocks access until real credentials are set.
      clientID: config.get('GOOGLE_CLIENT_ID') || 'unconfigured',
      clientSecret: config.get('GOOGLE_CLIENT_SECRET') || 'unconfigured',
      callbackURL: `${config.get('API_BASE_URL')}/auth/google/callback`,
      scope: ['email', 'profile'],
    });
  }

  async validate(_at: string, _rt: string, profile: Profile, done: VerifyCallback): Promise<void> {
    const email = profile.emails?.[0]?.value;
    if (!email) return done(new Error('Google account has no email'), undefined);
    const user = await this.users.findOrCreateFromOAuth({
      provider: 'google',
      providerUserId: profile.id,
      email,
      name: profile.displayName,
      avatarUrl: profile.photos?.[0]?.value,
    });
    done(null, user);
  }
}
