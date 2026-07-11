import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { User } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { setAuthCookies, clearAuthCookies, REFRESH_COOKIE } from './auth.cookies';
import { AppConfigService } from '../config/app-config.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import type { AuthUser } from './strategies/jwt.strategy';
import { UsersService } from '../users/users.service';
import { computeTrialEndsAt } from '../referrals/referrals.service';

function toPublic(user: Pick<User, 'id' | 'email' | 'name' | 'avatarUrl' | 'locale' | 'createdAt' | 'bonusDays'>) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    locale: user.locale,
    // Soft free-trial end (createdAt + 7 base days + referral bonus days). Display only.
    trialEndsAt: computeTrialEndsAt(user.createdAt, user.bonusDays).toISOString(),
  };
}

type ReqWithCookies = FastifyRequest & { cookies?: Record<string, string> };

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UsersService,
    private readonly config: AppConfigService,
  ) {}

  // Tight per-IP limit on credential endpoints to blunt brute-force / credential-stuffing.
  // Overrides the lenient global throttle (100/min) for these routes only.
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: FastifyReply) {
    const { user, tokens } = await this.auth.register(dto);
    setAuthCookies(res, tokens, this.config);
    return { user: toPublic(user) };
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: FastifyReply) {
    const { user, tokens } = await this.auth.login(dto);
    setAuthCookies(res, tokens, this.config);
    return { user: toPublic(user) };
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: ReqWithCookies, @Res({ passthrough: true }) res: FastifyReply) {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) throw new UnauthorizedException('auth.invalid_token');
    const tokens = await this.auth.refresh(token);
    setAuthCookies(res, tokens, this.config);
    return { ok: true };
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@Req() req: ReqWithCookies, @Res({ passthrough: true }) res: FastifyReply) {
    await this.auth.logout(req.cookies?.[REFRESH_COOKIE]);
    clearAuthCookies(res, this.config);
    return { ok: true };
  }

  /** Which OAuth providers are configured — the frontend uses this to show/hide buttons. */
  @Get('providers')
  providers() {
    return {
      google: this.config.googleEnabled,
      github: this.config.githubEnabled,
      facebook: this.config.facebookEnabled,
    };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() current: AuthUser) {
    const user = await this.users.publicById(current.userId);
    if (!user) throw new UnauthorizedException('auth.unauthorized');
    return { user: toPublic(user) };
  }
}
