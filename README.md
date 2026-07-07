# PostPost

Minimalist, black-and-white **social-media publishing CRM**. Connect your accounts
(Instagram, X, LinkedIn, TikTok, YouTube, Facebook, Threads, Bluesky), schedule posts across
every platform from one dashboard, or publish via API / AI agents (MCP).

- **Frontend:** Next.js (App Router, TypeScript, CSS Modules), `next-intl` (ru/en), Inter font,
  SEO/GEO/AIEO landing.
- **Backend:** NestJS on Fastify (HTTP/2 + TLS), PostgreSQL (Prisma), Redis, argon2, JWT,
  OAuth (Google/Facebook/GitHub), gRPC, HTTP `QUERY` search.
- **Infra:** Docker Compose (Postgres 16 + Redis 7), PM2.

## Quick start

```bash
# 1. infra
docker compose up -d

# 2. backend
cd backend
cp .env.example .env
npm install
npm run cert            # self-signed TLS certs
npx prisma migrate dev
npm run start:dev       # https://localhost:4000  (gRPC :50051)

# 3. frontend (new terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev             # http://localhost:3000  -> /ru or /en
```

See [`.claude/skills/run-local`](.claude/skills/run-local/SKILL.md) for details and troubleshooting.

## OAuth setup

Create apps in each provider console and fill `backend/.env`:

| Provider | Console | Redirect URI |
|----------|---------|--------------|
| Google   | https://console.cloud.google.com/ | `https://localhost:4000/auth/google/callback` |
| GitHub   | https://github.com/settings/developers | `https://localhost:4000/auth/github/callback` |
| Facebook | https://developers.facebook.com/apps | `https://localhost:4000/auth/facebook/callback` |

OAuth keys are optional for local email/password auth; the buttons only work once keys are set.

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
backend/   NestJS + Fastify API (auth, accounts, search, gRPC)
frontend/  Next.js app (landing, auth, dashboard)
proto/     gRPC contract
```

Contributor/agent notes live in [`CLAUDE.md`](CLAUDE.md).

> Social-network connectors and gRPC publishing are structured stubs today — they need registered
> apps + API keys. See [`.claude/skills/add-social-connector`](.claude/skills/add-social-connector/SKILL.md).
