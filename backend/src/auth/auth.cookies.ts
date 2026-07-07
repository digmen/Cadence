import type { FastifyReply } from 'fastify';
import type { AppConfigService } from '../config/app-config.service';
import type { TokenPair } from './token.service';

export const ACCESS_COOKIE = 'pp_access';
export const REFRESH_COOKIE = 'pp_refresh';

/**
 * Resolve the cookie Domain. Browsers reject cookies scoped to `Domain=localhost`, so in local
 * dev we return `undefined` — a host-only cookie that actually persists. Only a real domain is
 * passed through.
 */
function cookieDomain(config: AppConfigService): string | undefined {
  const domain = config.get('COOKIE_DOMAIN');
  if (!domain || domain === 'localhost') return undefined;
  return domain;
}

/** Write access + refresh tokens as httpOnly cookies. */
export function setAuthCookies(reply: FastifyReply, tokens: TokenPair, config: AppConfigService): void {
  const secure = config.isProd;
  const domain = cookieDomain(config);
  reply.setCookie(ACCESS_COOKIE, tokens.accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    domain,
    path: '/',
    maxAge: config.get('JWT_ACCESS_TTL'),
  });
  reply.setCookie(REFRESH_COOKIE, tokens.refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    domain,
    path: '/',
    maxAge: config.get('JWT_REFRESH_TTL'),
  });
}

/** Clear auth cookies on logout. */
export function clearAuthCookies(reply: FastifyReply, config: AppConfigService): void {
  const opts = { path: '/', domain: cookieDomain(config) };
  reply.clearCookie(ACCESS_COOKIE, opts);
  reply.clearCookie(REFRESH_COOKIE, opts);
}
