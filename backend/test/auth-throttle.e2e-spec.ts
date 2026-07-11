import { Test } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import cookie from '@fastify/cookie';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';

/**
 * Brute-force protection: the login endpoint carries a strict per-IP throttle (10/min) that
 * overrides the lenient global limit. Requires Postgres + Redis (docker compose up -d).
 */
describe('Auth throttle (e2e)', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.register(cookie);
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 429 after too many login attempts from one IP', async () => {
    const payload = { email: 'nobody@postpost.test', password: 'wrong-password-xyz' };
    const statuses: number[] = [];
    for (let i = 0; i < 13; i++) {
      const res = await app.inject({ method: 'POST', url: '/auth/login', payload });
      statuses.push(res.statusCode);
    }
    // Before the cap, bad credentials return 401; once the per-IP limit is hit we get 429.
    expect(statuses).toContain(429);
    expect(statuses[statuses.length - 1]).toBe(429);
    // And it should not have let all 13 through as 401s.
    expect(statuses.filter((s) => s === 401).length).toBeLessThanOrEqual(10);
  });
});
