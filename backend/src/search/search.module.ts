import { Module } from '@nestjs/common';
import { HttpException } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { SearchService } from './search.service';

@Module({
  providers: [SearchService],
  exports: [SearchService],
})
export class SearchModule {}

/**
 * Registers the `/search` route under the HTTP QUERY method on the raw Fastify instance.
 * QUERY is a safe, body-carrying search method (IETF draft) — it replaces GET-with-body for
 * search. NestJS controllers can't map custom methods, so we wire it directly and delegate to
 * the DI-managed SearchService. Must be called after app creation but before `listen`.
 */
export function registerSearchQueryRoute(app: NestFastifyApplication): void {
  const instance = app.getHttpAdapter().getInstance();
  const search = app.get(SearchService);

  // Teach Fastify about the QUERY method (idempotent; body allowed).
  if (typeof instance.addHttpMethod === 'function') {
    instance.addHttpMethod('QUERY', { hasBody: true });
  }

  instance.route({
    method: 'QUERY' as never,
    url: '/search',
    handler: async (req, reply) => {
      try {
        const result = await search.search(req.body);
        reply.send(result);
      } catch (err) {
        if (err instanceof HttpException) {
          reply.code(err.getStatus()).send(err.getResponse());
          return;
        }
        throw err;
      }
    },
  });
}
