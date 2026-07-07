import { Test } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import cookie from '@fastify/cookie';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/** Requires Postgres + Redis (docker compose up -d). */
describe('Posts (e2e)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  const email = `posts_${Date.now()}@cadence.test`;
  const password = 'password123';
  let authCookies = '';
  let connectionId = '';

  const cookiesFromHeader = (h: string | string[] | undefined): string => {
    const arr = Array.isArray(h) ? h : h ? [h] : [];
    return arr.map((c) => c.split(';')[0]).join('; ');
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.register(cookie);
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    prisma = app.get(PrismaService);

    const reg = await app.inject({ method: 'POST', url: '/auth/register', payload: { email, password } });
    authCookies = cookiesFromHeader(reg.headers['set-cookie']);
    // A demo connection to target (stub connector — no real network on publish).
    const connect = await app.inject({
      method: 'POST',
      url: '/accounts/connect',
      headers: { cookie: authCookies },
      payload: { platform: 'x' },
    });
    connectionId = connect.json().connection.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('requires auth', async () => {
    const res = await app.inject({ method: 'GET', url: '/posts' });
    expect(res.statusCode).toBe(401);
  });

  it('validates the payload', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/posts',
      headers: { cookie: authCookies },
      payload: { text: '', connectionIds: [] },
    });
    expect(res.statusCode).toBe(400);
  });

  it('schedules a future post (status scheduled, not published)', async () => {
    const scheduledAt = new Date(Date.now() + 3600_000).toISOString();
    const res = await app.inject({
      method: 'POST',
      url: '/posts',
      headers: { cookie: authCookies },
      payload: { text: 'scheduled hello', connectionIds: [connectionId], scheduledAt },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().status).toBe('scheduled');
    expect(res.json().targets[0].platform).toBe('x');

    const list = await app.inject({ method: 'GET', url: '/posts', headers: { cookie: authCookies } });
    expect(list.json().length).toBeGreaterThanOrEqual(1);
  });

  it('publishing now to a stub connector marks the post failed (no network)', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/posts',
      headers: { cookie: authCookies },
      payload: { text: 'publish now', connectionIds: [connectionId], publishNow: true },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().status).toBe('failed');
    expect(res.json().targets[0].error).toBeTruthy();
  });
});
