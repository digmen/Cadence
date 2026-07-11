import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import type { Platform } from '@prisma/client';
import { AccountsService } from './accounts.service';
import { AppConfigService } from '../config/app-config.service';
import { PLATFORM_IDS } from '../common/platforms';

/**
 * Public OAuth callback endpoint (no JWT guard — the provider redirects the browser here; the user
 * is identified via the Redis-stored `state`). On success/failure it redirects back to the app's
 * Accounts page with a `?connected=` or `?error=` flag.
 */
@Controller('accounts')
export class OAuthController {
  constructor(
    private readonly accounts: AccountsService,
    private readonly config: AppConfigService,
  ) {}

  @Get(':platform/callback')
  async callback(
    @Param('platform') platform: string,
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') error: string | undefined,
    @Res() reply: FastifyReply,
  ) {
    const web = this.config.get('WEB_ORIGIN');
    const base = `${web}/en/dashboard/accounts`;
    // Explicit 302 — with @Res() Nest otherwise leaves the status at 200 and the browser won't follow.
    const go = (url: string) => reply.code(302).redirect(url);

    if (!PLATFORM_IDS.includes(platform as Platform)) {
      return go(`${base}?error=unknown_platform`);
    }
    if (error || !code || !state) {
      return go(`${base}?error=${encodeURIComponent(error ?? 'missing_code')}`);
    }
    try {
      await this.accounts.handleOAuthCallback(platform as Platform, code, state);
      return go(`${base}?connected=${platform}`);
    } catch {
      return go(`${base}?error=connect_failed`);
    }
  }
}
