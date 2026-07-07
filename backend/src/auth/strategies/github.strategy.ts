import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-github2';
import { AppConfigService } from '../../config/app-config.service';
import { UsersService } from '../../users/users.service';

type Done = (err: Error | null, user?: unknown) => void;

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(
    private readonly config: AppConfigService,
    private readonly users: UsersService,
  ) {
    super({
      clientID: config.get('GITHUB_CLIENT_ID') || 'unconfigured',
      clientSecret: config.get('GITHUB_CLIENT_SECRET') || 'unconfigured',
      callbackURL: `${config.get('API_BASE_URL')}/auth/github/callback`,
      scope: ['user:email'],
    });
  }

  async validate(_at: string, _rt: string, profile: Profile, done: Done): Promise<void> {
    // GitHub may hide the email; fall back to the noreply address so linking still works.
    const email =
      profile.emails?.[0]?.value ?? `${profile.id}+${profile.username}@users.noreply.github.com`;
    const user = await this.users.findOrCreateFromOAuth({
      provider: 'github',
      providerUserId: String(profile.id),
      email,
      name: profile.displayName ?? profile.username,
      avatarUrl: profile.photos?.[0]?.value,
    });
    done(null, user);
  }
}
