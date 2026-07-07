import { Test } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import cookie from '@fastify/cookie';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/** Requires Postgres + Redis (docker compose up -d). */
describe('Auth (e2e)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  const email = `e2e_${Date.now()}@postpost.test`;
  const password = 'password123';

  const cookiesFromHeader = (setCookie: string | string[] | undefined): string => {
    const arr = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [];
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
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('rejects invalid registration payloads', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: 'not-an-email', password: 'short' },
    });
    expect(res.statusCode).toBe(400);
  });

  it('runs the full lifecycle: register -> me -> refresh -> logout', async () => {
    // register
    const reg = await app.inject({ method: 'POST', url: '/auth/register', payload: { email, password } });
    expect(reg.statusCode).toBe(201);
    expect(reg.json().user.email).toBe(email);
    const regCookies = cookiesFromHeader(reg.headers['set-cookie']);
    expect(regCookies).toContain('pp_access=');
    expect(regCookies).toContain('pp_refresh=');

    // duplicate email is rejected
    const dup = await app.inject({ method: 'POST', url: '/auth/register', payload: { email, password } });
    expect(dup.statusCode).toBe(409);

    // wrong password rejected
    const badLogin = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email, password: 'wrong-password' },
    });
    expect(badLogin.statusCode).toBe(401);

    // login
    const login = await app.inject({ method: 'POST', url: '/auth/login', payload: { email, password } });
    expect(login.statusCode).toBe(200);
    const authCookies = cookiesFromHeader(login.headers['set-cookie']);

    // protected route with cookie
    const me = await app.inject({ method: 'GET', url: '/auth/me', headers: { cookie: authCookies } });
    expect(me.statusCode).toBe(200);
    expect(me.json().user.email).toBe(email);

    // protected route without cookie is 401
    const meAnon = await app.inject({ method: 'GET', url: '/auth/me' });
    expect(meAnon.statusCode).toBe(401);

    // refresh rotates tokens
    const refresh = await app.inject({ method: 'POST', url: '/auth/refresh', headers: { cookie: authCookies } });
    expect(refresh.statusCode).toBe(200);
    const rotated = cookiesFromHeader(refresh.headers['set-cookie']);
    expect(rotated).toContain('pp_refresh=');

    // old refresh token is now invalid (rotation invalidated the jti)
    const reuseOld = await app.inject({ method: 'POST', url: '/auth/refresh', headers: { cookie: authCookies } });
    expect(reuseOld.statusCode).toBe(401);

    // logout clears cookies
    const logout = await app.inject({ method: 'POST', url: '/auth/logout', headers: { cookie: rotated } });
    expect(logout.statusCode).toBe(200);
  });
});
