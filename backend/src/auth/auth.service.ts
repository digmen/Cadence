import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { User } from '@prisma/client';
import { UsersService } from '../users/users.service';
import { ReferralsService } from '../referrals/referrals.service';
import { TokenService, TokenPair } from './token.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly tokens: TokenService,
    private readonly referrals: ReferralsService,
  ) {}

  /** Hash a password with argon2id. */
  private hash(password: string): Promise<string> {
    return argon2.hash(password, { type: argon2.argon2id });
  }

  async register(dto: RegisterDto): Promise<{ user: User; tokens: TokenPair }> {
    const existing = await this.users.findByEmail(dto.email);
    if (existing) throw new ConflictException('auth.email_taken');

    const passwordHash = await this.hash(dto.password);
    const user = await this.users.createLocal({
      email: dto.email,
      passwordHash,
      name: dto.name,
      locale: dto.locale,
    });
    await this.referrals.applyReferralOnSignup(user.id, dto.ref);
    const tokens = await this.tokens.issue(user);
    return { user, tokens };
  }

  /** Return the user only if email + password match. */
  async validateCredentials(email: string, password: string): Promise<User> {
    const user = await this.users.findByEmail(email);
    if (!user?.passwordHash) throw new UnauthorizedException('auth.invalid_credentials');
    const ok = await argon2.verify(user.passwordHash, password);
    if (!ok) throw new UnauthorizedException('auth.invalid_credentials');
    return user;
  }

  async login(dto: LoginDto): Promise<{ user: User; tokens: TokenPair }> {
    const user = await this.validateCredentials(dto.email, dto.password);
    const tokens = await this.tokens.issue(user);
    return { user, tokens };
  }

  /** Rotate refresh token: verify + invalidate old jti, issue a new pair. */
  async refresh(refreshToken: string): Promise<TokenPair> {
    const payload = await this.tokens.verifyRefresh(refreshToken);
    await this.tokens.revoke(payload.sub, payload.jti);
    const user = await this.users.findById(payload.sub);
    if (!user) throw new UnauthorizedException('auth.invalid_token');
    return this.tokens.issue(user);
  }

  /** Best-effort logout: invalidate the presented refresh token. */
  async logout(refreshToken?: string): Promise<void> {
    if (!refreshToken) return;
    try {
      const payload = await this.tokens.verifyRefresh(refreshToken);
      await this.tokens.revoke(payload.sub, payload.jti);
    } catch {
      // token already invalid — nothing to do
    }
  }
}
