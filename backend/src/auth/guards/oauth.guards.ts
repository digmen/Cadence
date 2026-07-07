import { ExecutionContext, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AppConfigService } from '../../config/app-config.service';

/**
 * OAuth guards that fail cleanly (503 auth.oauth_disabled) when the provider has no
 * credentials configured, instead of redirecting users into a broken provider flow.
 */

@Injectable()
export class GoogleOAuthGuard extends AuthGuard('google') {
  constructor(private readonly config: AppConfigService) {
    super();
  }
  canActivate(ctx: ExecutionContext) {
    if (!this.config.googleEnabled) throw new ServiceUnavailableException('auth.oauth_disabled');
    return super.canActivate(ctx);
  }
}

@Injectable()
export class GithubOAuthGuard extends AuthGuard('github') {
  constructor(private readonly config: AppConfigService) {
    super();
  }
  canActivate(ctx: ExecutionContext) {
    if (!this.config.githubEnabled) throw new ServiceUnavailableException('auth.oauth_disabled');
    return super.canActivate(ctx);
  }
}

@Injectable()
export class FacebookOAuthGuard extends AuthGuard('facebook') {
  constructor(private readonly config: AppConfigService) {
    super();
  }
  canActivate(ctx: ExecutionContext) {
    if (!this.config.facebookEnabled) throw new ServiceUnavailableException('auth.oauth_disabled');
    return super.canActivate(ctx);
  }
}
