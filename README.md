# Cadence

A minimalist, black-and-white **social-media publishing CRM**. Connect your accounts
(Instagram, X, LinkedIn, TikTok, YouTube, Facebook, Threads, Bluesky), schedule posts across
every platform from one dashboard, or publish programmatically via the API / gRPC — including
from AI agents (MCP).

Full-stack TypeScript monorepo: a NestJS API and a Next.js frontend, built and shipped together.

## Tech stack

**Backend** — NestJS on the **Fastify** adapter, HTTP/2 + TLS, PostgreSQL via **Prisma**,
Redis (`ioredis`) for caching and refresh-token storage, Passport (local + Google/GitHub/Facebook
OAuth), **argon2id** password hashing, JWT access + rotating refresh tokens, a gRPC hybrid
microservice for programmatic publishing, and an HTTP **`QUERY`**-method search endpoint.

**Frontend** — Next.js (App Router, TypeScript, CSS Modules), `next-intl` (ru/en), self-hosted
Inter font, TanStack Query, a black/white design system with fluid responsive layout
(`clamp()` + container queries), and an SEO/GEO/AIEO-optimized marketing site (structured data,
sitemap, `llms.txt`, hreflang).

**Infra** — Docker Compose (Postgres 16 + Redis 7), PM2 for production process management.

## Features

- **Auth** — email/password (argon2id) + Google/GitHub/Facebook OAuth, with account linking.
  Short-lived JWT access token + rotating refresh token (stored in Redis), delivered as httpOnly
  cookies. Login/register/refresh are rate-limited.
- **Accounts CRM** — connect, list, and disconnect social accounts; tokens are AES-256-GCM
  encrypted at rest and never logged.
- **Composer & scheduling** — write once, publish to multiple platforms; schedule for later via
  a cron worker, or publish immediately.
- **Media** — attach images/video to a post; uploads are sniffed by file signature (not trusted
  by client-supplied content-type) before being stored.
- **Analytics** — per-post, per-platform engagement metrics (likes/reposts/replies), refreshed
  from each platform's API.
- **Referrals** — every user gets a shareable referral code; signups through it extend the trial
  for both sides.
- **Search** — `/search` over the HTTP **`QUERY`** method (body-carrying GET), cached in Redis.
- **gRPC** — a `Publisher` service over HTTP/2 for programmatic and AI-agent publishing.
- **i18n** — every user-facing string flows through message catalogs (`ru`/`en`) on both ends.

## Publishing today: Bluesky

Bluesky is wired end-to-end over the AT Protocol (no OAuth app registration needed):

1. On [bsky.app](https://bsky.app), go to **Settings → App Passwords** and create one.
2. In the Cadence dashboard, open the **Bluesky** card → **Connect**, enter your handle
   (e.g. `name.bsky.social`) and the app password.
3. Write a post in the composer, pick your Bluesky account, and **Publish now** — it appears on
   your profile, with a link surfaced in the posts list.
4. Or **Schedule** it — a cron worker (`PostsScheduler`, runs every minute) publishes it when due.

Every other platform connects as a clearly-labelled demo connection until a real connector is
implemented (see [Adding a connector](#adding-a-social-connector) below).

## Quick start

```bash
# 1. infra
docker compose up -d

# 2. backend
cd backend
cp .env.example .env
npm install
npm run cert            # self-signed TLS certs (for HTTP/2)
npx prisma migrate dev
npm run start:dev       # https://localhost:4000  (gRPC :50051)

# 3. frontend (new terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev             # http://localhost:3000  -> /ru or /en
```

> **Browser dev tip:** the backend defaults to HTTP/2 over a self-signed cert, which the browser
> will warn about. For a frictionless local demo, start the backend with `TLS_ENABLED=false`
> (plain HTTP/1) so the frontend can call it without cert prompts. HTTP/2 + TLS stays available
> and is exercised by the test suite.

### Troubleshooting

- **`ERR_CERT` in the browser** — expected with a self-signed cert; accept it, or regenerate
  with `npm run cert`, or run with `TLS_ENABLED=false` locally.
- **DB connection refused** — check `docker compose ps` shows Postgres healthy, and that
  `DATABASE_URL` in `backend/.env` matches `docker-compose.yml`.
- **`/search` returns 404 on GET** — expected; it only accepts the HTTP `QUERY` method.

## OAuth setup

Create an app in each provider console and fill in `backend/.env`:

| Provider | Console | Redirect URI |
|----------|---------|--------------|
| Google   | https://console.cloud.google.com/ | `https://localhost:4000/auth/google/callback` |
| GitHub   | https://github.com/settings/developers | `https://localhost:4000/auth/github/callback` |
| Facebook | https://developers.facebook.com/apps | `https://localhost:4000/auth/facebook/callback` |

OAuth keys are optional for local email/password auth — the social buttons only light up once
keys are set.

## Adding a social connector

Connectors live in `backend/src/accounts/connectors/` and implement the `SocialConnector`
interface (`social-connector.interface.ts`). The Bluesky connector is the reference
implementation.

1. **Register an app** with the platform, get client id/secret + redirect URI, add them to
   `backend/.env` and document the keys in `backend/.env.example`.
2. **Create `xxx.connector.ts`** implementing `SocialConnector`:
   - `platform` — the `Platform` enum value.
   - `getAuthorizationUrl(state)` — build the OAuth consent URL.
   - `exchangeCode(code)` — swap the code for `{ accessToken, refreshToken?, expiresAt? }`.
   - `refresh(connection)` — refresh an expired token, if the platform supports it.
   - `publish(connection, payload)` — post content.
3. **Encrypt tokens** with `CryptoService` before persisting to `SocialConnection` — never store
   raw tokens.
4. **Register** the connector in `ConnectorRegistry`.
5. **Test** — mock the platform's HTTP calls, assert token encryption round-trips and that
   `getAuthorizationUrl` includes scopes + state.

Official API docs: [Instagram Graph API](https://developers.facebook.com/docs/instagram-platform) ·
[X API v2](https://developer.x.com/en/docs/x-api) ·
[LinkedIn](https://learn.microsoft.com/en-us/linkedin/marketing/) ·
[TikTok Content Posting API](https://developers.tiktok.com/doc/content-posting-api-get-started) ·
[YouTube Data API](https://developers.google.com/youtube/v3) ·
[Facebook Graph API](https://developers.facebook.com/docs/graph-api) ·
[Threads API](https://developers.facebook.com/docs/threads) ·
[Bluesky / AT Protocol](https://docs.bsky.app/)

Keep OAuth scopes minimal (least privilege), prefer refresh tokens, and publish through the gRPC
`Publisher` service so scheduling can be offloaded to a worker.

## Tests

```bash
cd backend  && npm test    # Jest unit + e2e (supertest)
cd frontend && npm test    # Jest + React Testing Library
```

## Production (PM2)

```bash
cd backend && npm run build
cd frontend && npm run build
pm2 start ecosystem.config.js && pm2 save
pm2 startup                # enables OS-level autostart
```

## Project layout

```
backend/   NestJS + Fastify API (auth, accounts, posts, media, analytics, referrals, gRPC)
frontend/  Next.js app (marketing site, auth, dashboard)
proto/     gRPC contract
```

## Status

Landing, auth (local + OAuth), the dashboard, database, caching, i18n, SEO and the test suites
are functional. Bluesky is wired end-to-end for real publishing; the remaining platform
connectors are structured stubs pending registered apps and API keys.
