import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { ConnectDto } from './dto/connect.dto';
import { ConnectBlueskyDto } from './dto/connect-bluesky.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/strategies/jwt.strategy';

@Controller('accounts')
@UseGuards(JwtAuthGuard)
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  /** Connected social accounts for the current user. */
  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.accounts.list(user.userId);
  }

  /** Platform catalog with connected/configured flags (dashboard grid). */
  @Get('available')
  available(@CurrentUser() user: AuthUser) {
    return this.accounts.available(user.userId);
  }

  /** Start connecting a platform (OAuth redirect if configured, else demo connection). */
  @Post('connect')
  connect(@CurrentUser() user: AuthUser, @Body() dto: ConnectDto) {
    return this.accounts.connect(user.userId, dto.platform, dto.displayName);
  }

  /** Connect a real Bluesky account with a handle + app password. */
  @Post('bluesky/connect')
  connectBluesky(@CurrentUser() user: AuthUser, @Body() dto: ConnectBlueskyDto) {
    return this.accounts.connectBluesky(user.userId, dto.identifier, dto.appPassword);
  }

  @Delete(':id')
  async disconnect(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.accounts.disconnect(user.userId, id);
    return { ok: true };
  }
}
