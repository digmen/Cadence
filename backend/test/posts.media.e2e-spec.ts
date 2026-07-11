import { Test } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/** Requires Postgres + Redis (docker compose up -d). */
describe('Post media + analytics (e2e)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  const email = `media_${Date.now()}@cadence.test`;
  const password = 'password123';
  let authCookies = '';
  let createdMediaId = '';

  const cookiesFromHeader = (h: string | string[] | undefined): string => {
    const arr = Array.isArray(h) ? h : h ? [h] : [];
    return arr.map((c) => c.split(';')[0]).join('; ');
  };

  // A real 1×1 transparent PNG (valid magic bytes).
  const PNG_1x1 = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  );
  const boundary = '----cadenceTestBoundary';
  const mpBody = (bytes: Buffer, contentType: string, filename = 'a.png') =>
    Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\n` +
          `Content-Type: ${contentType}\r\n\r\n`,
      ),
      bytes,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);
  const mpHeaders = (cookie: string) => ({
    cookie,
    'content-type': `multipart/form-data; boundary=${boundary}`,
  });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.register(cookie);
    await app.register(multipart, { limits: { fileSize: 1_000_000, files: 1 } });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    prisma = app.get(PrismaService);

    const reg = await app.inject({ method: 'POST', url: '/auth/register', payload: { email, password } });
    authCookies = cookiesFromHeader(reg.headers['set-cookie']);
  });

  afterAll(async () => {
    if (createdMediaId) await prisma.postMedia.deleteMany({ where: { id: createdMediaId } });
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('media upload requires auth', async () => {
    const res = await app.inject({ method: 'POST', url: '/posts/media' });
    expect(res.statusCode).toBe(401);
  });

  it('rejects a non-multipart upload', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/posts/media',
      headers: { cookie: authCookies, 'content-type': 'application/json' },
      payload: { not: 'a file' },
    });
    expect(res.statusCode).toBe(400);
  });

  it('accepts a real PNG and serves it back only to the authenticated owner', async () => {
    const up = await app.inject({
      method: 'POST',
      url: '/posts/media',
      headers: mpHeaders(authCookies),
      payload: mpBody(PNG_1x1, 'image/png'),
    });
    expect(up.statusCode).toBe(201);
    const media = up.json();
    expect(media.mimeType).toBe('image/png');
    createdMediaId = media.id;

    // Unauthenticated request for the raw bytes is rejected (owner-scoped, not public-by-id).
    const anon = await app.inject({ method: 'GET', url: `/posts/media/${createdMediaId}/raw` });
    expect(anon.statusCode).toBe(401);

    // The owner can fetch it.
    const owner = await app.inject({
      method: 'GET',
      url: `/posts/media/${createdMediaId}/raw`,
      headers: { cookie: authCookies },
    });
    expect(owner.statusCode).toBe(200);
    expect(owner.headers['content-type']).toContain('image/png');
  });

  it('rejects a file whose bytes are not a real image, even with an image Content-Type', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/posts/media',
      headers: mpHeaders(authCookies),
      payload: mpBody(Buffer.from('this is definitely not an image'), 'image/png'),
    });
    expect(res.statusCode).toBe(400);
  });

  it('does not let another user read the first user\'s media (IDOR)', async () => {
    const email2 = `media2_${Date.now()}@cadence.test`;
    const reg2 = await app.inject({ method: 'POST', url: '/auth/register', payload: { email: email2, password } });
    const cookies2 = cookiesFromHeader(reg2.headers['set-cookie']);
    const res = await app.inject({
      method: 'GET',
      url: `/posts/media/${createdMediaId}/raw`,
      headers: { cookie: cookies2 },
    });
    expect(res.statusCode).toBe(404);
    await prisma.user.deleteMany({ where: { email: email2 } });
  });

  it('returns an analytics summary', async () => {
    const res = await app.inject({ method: 'GET', url: '/posts/analytics?range=30', headers: { cookie: authCookies } });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.range).toBe(30);
    expect(Array.isArray(body.heatmap)).toBe(true);
    expect(body.heatmap).toHaveLength(30);
    expect(body.totals).toHaveProperty('likes');
  });

  it('metrics refresh returns a count', async () => {
    const res = await app.inject({ method: 'POST', url: '/posts/metrics/refresh', headers: { cookie: authCookies } });
    expect(res.statusCode).toBe(201);
    expect(typeof res.json().updated).toBe('number');
  });
});
