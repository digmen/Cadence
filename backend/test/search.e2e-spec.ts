import { Test } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from '../src/app.module';
import { registerSearchQueryRoute } from '../src/search/search.module';

/** Requires Postgres + Redis (docker compose up -d). Exercises the HTTP QUERY method. */
describe('Search via HTTP QUERY (e2e)', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    registerSearchQueryRoute(app);
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('QUERY /search returns matching platforms', async () => {
    const res = await app.inject({ method: 'QUERY' as never, url: '/search', payload: { q: 'insta' } });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.results.map((r: { id: string }) => r.id)).toContain('instagram');
    expect(body.cached).toBe(false);
  });

  it('serves the second identical QUERY from Redis cache', async () => {
    const payload = { q: 'video', limit: 5 };
    const first = await app.inject({ method: 'QUERY' as never, url: '/search', payload });
    expect(first.json().cached).toBe(false);
    const second = await app.inject({ method: 'QUERY' as never, url: '/search', payload });
    expect(second.json().cached).toBe(true);
    expect(second.json().count).toBe(first.json().count);
  });

  it('filters by platform ids', async () => {
    const res = await app.inject({ method: 'QUERY' as never, url: '/search', payload: { platforms: ['x', 'bluesky'] } });
    const ids = res.json().results.map((r: { id: string }) => r.id).sort();
    expect(ids).toEqual(['bluesky', 'x']);
  });

  it('rejects an invalid body with 400', async () => {
    const res = await app.inject({ method: 'QUERY' as never, url: '/search', payload: { limit: 999 } });
    expect(res.statusCode).toBe(400);
  });

  it('does not answer GET /search (QUERY only)', async () => {
    const res = await app.inject({ method: 'GET', url: '/search' });
    expect(res.statusCode).toBe(404);
  });
});
