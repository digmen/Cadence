import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { AppConfigService } from '../config/app-config.service';
import { RedisService } from '../redis/redis.service';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

interface AccessPayload {
  sub: string;
  email: string;
}
interface RefreshPayload {
  sub: string;
  jti: string;
}

@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: AppConfigService,
    private readonly redis: RedisService,
  ) {}

  private refreshKey(userId: string, jti: string): string {
    return `refresh:${userId}:${jti}`;
  }

  /** Sign a fresh access + refresh pair and persist the refresh jti in Redis. */
  async issue(user: { id: string; email: string }): Promise<TokenPair> {
    const jti = randomUUID();
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email } satisfies AccessPayload,
      { secret: this.config.get('JWT_ACCESS_SECRET'), expiresIn: this.config.get('JWT_ACCESS_TTL') },
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, jti } satisfies RefreshPayload,
      { secret: this.config.get('JWT_REFRESH_SECRET'), expiresIn: this.config.get('JWT_REFRESH_TTL') },
    );
    await this.redis.client.set(
      this.refreshKey(user.id, jti),
      '1',
      'EX',
      this.config.get('JWT_REFRESH_TTL'),
    );
    return { accessToken, refreshToken };
  }

  /** Verify a refresh token, ensure its jti is still active, and return its claims. */
  async verifyRefresh(token: string): Promise<RefreshPayload> {
    let payload: RefreshPayload;
    try {
      payload = await this.jwt.verifyAsync<RefreshPayload>(token, {
        secret: this.config.get('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('auth.invalid_token');
    }
    const active = await this.redis.client.exists(this.refreshKey(payload.sub, payload.jti));
    if (!active) throw new UnauthorizedException('auth.invalid_token');
    return payload;
  }

  /** Invalidate a single refresh jti (rotation / logout). */
  async revoke(userId: string, jti: string): Promise<void> {
    await this.redis.del(this.refreshKey(userId, jti));
  }
}
