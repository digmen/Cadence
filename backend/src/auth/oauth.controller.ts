import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { User } from '@prisma/client';
import { TokenService } from './token.service';
import { AppConfigService } from '../config/app-config.service';
import { setAuthCookies } from './auth.cookies';
import { GoogleOAuthGuard, GithubOAuthGuard, FacebookOAuthGuard } from './guards/oauth.guards';

/**
 * OAuth sign-in. Each provider has a start route (redirects to the provider) and a callback
 * route (Passport populates req.user; we mint our own tokens and bounce back to the web app).
 */
@Controller('auth')
export class OAuthController {
  constructor(
    private readonly tokens: TokenService,
    private readonly config: AppConfigService,
  ) {}

  private async finish(req: FastifyRequest, res: FastifyReply): Promise<void> {
    const user = (req as FastifyRequest & { user: User }).user;
    const tokens = await this.tokens.issue(user);
    setAuthCookies(res, tokens, this.config);
    const locale = user.locale === 'ru' ? 'ru' : 'en';
    await res.redirect(`${this.config.get('WEB_ORIGIN')}/${locale}/dashboard`);
  }

  // ── Google ───────────────────────────────────────────────────────────────────
  @Get('google')
  @UseGuards(GoogleOAuthGuard)
  google(): void {
    /* guard redirects to Google */
  }

  @Get('google/callback')
  @UseGuards(GoogleOAuthGuard)
  googleCallback(@Req() req: FastifyRequest, @Res() res: FastifyReply) {
    return this.finish(req, res);
  }

  // ── GitHub ───────────────────────────────────────────────────────────────────
  @Get('github')
  @UseGuards(GithubOAuthGuard)
  github(): void {
    /* guard redirects to GitHub */
  }

  @Get('github/callback')
  @UseGuards(GithubOAuthGuard)
  githubCallback(@Req() req: FastifyRequest, @Res() res: FastifyReply) {
    return this.finish(req, res);
  }

  // ── Facebook ─────────────────────────────────────────────────────────────────
  @Get('facebook')
  @UseGuards(FacebookOAuthGuard)
  facebook(): void {
    /* guard redirects to Facebook */
  }

  @Get('facebook/callback')
  @UseGuards(FacebookOAuthGuard)
  facebookCallback(@Req() req: FastifyRequest, @Res() res: FastifyReply) {
    return this.finish(req, res);
  }
}
