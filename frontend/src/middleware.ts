import createMiddleware from 'next-intl/middleware';
import type { NextRequest } from 'next/server';
import { routing } from './i18n/routing';

const handle = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const response = handle(request);
  // next-intl sets NEXT_LOCALE without the HttpOnly flag (flagged by scanners). The locale is only
  // ever read server-side (the URL is the source of truth), so re-issue it as HttpOnly — no JS
  // needs it, which removes the "Cookie No HttpOnly" finding without changing behaviour.
  const locale = response.cookies.get('NEXT_LOCALE');
  if (locale) {
    response.cookies.set('NEXT_LOCALE', locale.value, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}

export const config = {
  // Match all paths EXCEPT: the backend API paths we proxy to Nest via next.config rewrites
  // (auth/accounts/posts/search/health) — those must not be locale-redirected — plus Next
  // internals and files with an extension.
  matcher: ['/((?!api|auth|accounts|posts|referrals|search|health|_next|_vercel|.*\\..*).*)'],
};
