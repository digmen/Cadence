import { Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ReferralsService } from './referrals.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/strategies/jwt.strategy';

@Controller('referrals')
@UseGuards(JwtAuthGuard)
export class ReferralsController {
  constructor(private readonly referrals: ReferralsService) {}

  /** Referral code + counts + trial countdown for the current user. */
  @Get()
  summary(@CurrentUser() user: AuthUser) {
    return this.referrals.summary(user.userId);
  }

  /** Publish a pre-filled post to the user's Bluesky and claim the one-time share bonus. */
  @Post('share')
  @HttpCode(200)
  share(@CurrentUser() user: AuthUser) {
    return this.referrals.share(user.userId);
  }
}
