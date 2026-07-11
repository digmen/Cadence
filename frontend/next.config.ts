import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

// Where the NestJS backend actually listens. Use 127.0.0.1 (not "localhost") so the Node proxy
// never gets caught by the IPv6/IPv4 loopback ambiguity that breaks browser CORS preflights.
const BACKEND_ORIGIN = process.env.BACKEND_ORIGIN ?? 'http://127.0.0.1:4000';
const isProd = process.env.NODE_ENV === 'production';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Keep the bundle lean; no source maps in prod.
  productionBrowserSourceMaps: false,
  // Proxy API calls to the backend so the browser talks *same-origin* (localhost:3000). This
  // eliminates cross-origin CORS preflights entirely — no more "Method DELETE/QUERY not allowed"
  // and no IPv4-vs-IPv6 loopback surprises. Cookies flow through because they're scoped to
  // `localhost` (port-agnostic).
  async rewrites() {
    return [
      { source: '/auth/:path*', destination: `${BACKEND_ORIGIN}/auth/:path*` },
      { source: '/accounts/:path*', destination: `${BACKEND_ORIGIN}/accounts/:path*` },
      { source: '/posts/:path*', destination: `${BACKEND_ORIGIN}/posts/:path*` },
      { source: '/referrals', destination: `${BACKEND_ORIGIN}/referrals` },
      { source: '/referrals/:path*', destination: `${BACKEND_ORIGIN}/referrals/:path*` },
      { source: '/search', destination: `${BACKEND_ORIGIN}/search` },
      { source: '/health', destination: `${BACKEND_ORIGIN}/health` },
    ];
  },
  // Baseline security headers (defense-in-depth).
  async headers() {
    // Content-Security-Policy. Everything is same-origin (the API is proxied through this host),
    // fonts are self-hosted and images are local/data-URIs, so the policy can be tight. Next's
    // App Router injects inline hydration scripts/styles, so 'unsafe-inline' is required there;
    // a nonce-based policy is the future hardening step. `connect-src 'self'` covers the proxied
    // API and websockets in dev.
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'" + (isProd ? '' : " 'unsafe-eval'"),
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'" + (isProd ? '' : ' ws:'),
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join('; ');
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
