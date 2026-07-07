import { Test } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import cookie from '@fastify/cookie';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/** Requires Postgres + Redis (docker compose up -d). */
describe('Accounts (e2e)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  const email = `acc_${Date.now()}@postpost.test`;
  const password = 'password123';
  let authCookies = '';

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
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('requires auth', async () => {
    const res = await app.inject({ method: 'GET', url: '/accounts' });
    expect(res.statusCode).toBe(401);
  });

  it('connects (demo), lists, and disconnects an account', async () => {
    const connect = await app.inject({
      method: 'POST',
      url: '/accounts/connect',
      headers: { cookie: authCookies },
      payload: { platform: 'instagram' },
    });
    expect(connect.statusCode).toBe(201);
    expect(connect.json().mode).toBe('demo');
    const id = connect.json().connection.id;

    const list = await app.inject({ method: 'GET', url: '/accounts', headers: { cookie: authCookies } });
    expect(list.json().some((c: { id: string }) => c.id === id)).toBe(true);
    // tokens must never be returned
    expect(JSON.stringify(list.json())).not.toContain('accessTokenEncrypted');

    const del = await app.inject({ method: 'DELETE', url: `/accounts/${id}`, headers: { cookie: authCookies } });
    expect(del.statusCode).toBe(200);

    const after = await app.inject({ method: 'GET', url: '/accounts', headers: { cookie: authCookies } });
    expect(after.json().some((c: { id: string }) => c.id === id)).toBe(false);
  });

  it('rejects an unknown platform', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/accounts/connect',
      headers: { cookie: authCookies },
      payload: { platform: 'myspace' },
    });
    expect(res.statusCode).toBe(400);
  });
});
