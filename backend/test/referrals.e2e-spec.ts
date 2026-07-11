import { Test } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import cookie from '@fastify/cookie';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/** Requires Postgres + Redis (docker compose up -d). */
describe('Referrals + trial (e2e)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  const ts = Date.now();
  const emailA = `ref_a_${ts}@cadence.test`;
  const emailB = `ref_b_${ts}@cadence.test`;
  const password = 'password123';

  const cookiesFrom = (h: string | string[] | undefined): string => {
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
  });

  afterAll(async () => {
    // Delete the referrer first (SET NULL clears the child's referredById), then the invited user.
    await prisma.user.deleteMany({ where: { email: { in: [emailA, emailB] } } });
    await app.close();
  });

  it('credits both sides on a referred signup and extends the trial', async () => {
    // Referrer A signs up and reads their referral code.
    const regA = await app.inject({ method: 'POST', url: '/auth/register', payload: { email: emailA, password } });
    expect(regA.statusCode).toBe(201);
    const cookiesA = cookiesFrom(regA.headers['set-cookie']);

    const sumA0 = await app.inject({ method: 'GET', url: '/referrals', headers: { cookie: cookiesA } });
    expect(sumA0.statusCode).toBe(200);
    const code = sumA0.json().code as string;
    expect(typeof code).toBe('string');
    expect(sumA0.json().bonusDays).toBe(0);
    expect(sumA0.json().referralCount).toBe(0);

    // Invited user B signs up with the code.
    const regB = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: emailB, password, ref: code },
    });
    expect(regB.statusCode).toBe(201);
    const cookiesB = cookiesFrom(regB.headers['set-cookie']);

    // Referrer earned +14 and now has 1 referral.
    const sumA1 = await app.inject({ method: 'GET', url: '/referrals', headers: { cookie: cookiesA } });
    expect(sumA1.json().referralCount).toBe(1);
    expect(sumA1.json().bonusDays).toBe(14);

    // Invited user earned +14 too.
    const sumB = await app.inject({ method: 'GET', url: '/referrals', headers: { cookie: cookiesB } });
    expect(sumB.json().bonusDays).toBe(14);

    // /auth/me reflects the extended trial (base 7 + 14 ≈ 21 days out).
    const meB = await app.inject({ method: 'GET', url: '/auth/me', headers: { cookie: cookiesB } });
    const daysOut = (new Date(meB.json().user.trialEndsAt).getTime() - Date.now()) / 86_400_000;
    expect(daysOut).toBeGreaterThan(20);
    expect(daysOut).toBeLessThan(22);
  });

  it('rejects the Bluesky share when no Bluesky account is connected', async () => {
    const reg = await app.inject({ method: 'POST', url: '/auth/register', payload: { email: `ref_c_${ts}@cadence.test`, password } });
    const cookies = cookiesFrom(reg.headers['set-cookie']);
    const res = await app.inject({ method: 'POST', url: '/referrals/share', headers: { cookie: cookies } });
    expect(res.statusCode).toBe(400);
    await prisma.user.deleteMany({ where: { email: `ref_c_${ts}@cadence.test` } });
  });

  it('requires auth for the referrals endpoint', async () => {
    const res = await app.inject({ method: 'GET', url: '/referrals' });
    expect(res.statusCode).toBe(401);
  });
});
