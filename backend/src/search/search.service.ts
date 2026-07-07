import { BadRequestException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { RedisService } from '../redis/redis.service';
import { PLATFORMS, PLATFORM_IDS } from '../common/platforms';

const searchSchema = z.object({
  q: z.string().max(200).optional(),
  platforms: z.array(z.enum(PLATFORM_IDS as [string, ...string[]])).max(20).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export type SearchCriteria = z.infer<typeof searchSchema>;

export interface SearchResult {
  query: SearchCriteria;
  count: number;
  results: typeof PLATFORMS;
  cached: boolean;
}

const CACHE_TTL_SECONDS = 30;

@Injectable()
export class SearchService {
  constructor(private readonly redis: RedisService) {}

  /**
   * Search the platform catalog. Accepts a request BODY (delivered via the HTTP QUERY method),
   * validates it, and caches results in Redis so repeat searches are served from cache.
   */
  async search(rawBody: unknown): Promise<SearchResult> {
    const parsed = searchSchema.safeParse(rawBody ?? {});
    if (!parsed.success) {
      throw new BadRequestException({
        message: 'validation.failed',
        issues: parsed.error.issues,
      });
    }
    const criteria = parsed.data;
    const cacheKey = `search:${JSON.stringify(criteria)}`;

    const cached = await this.redis.getJson<Omit<SearchResult, 'cached'>>(cacheKey);
    if (cached) return { ...cached, cached: true };

    const term = criteria.q?.trim().toLowerCase() ?? '';
    let results = PLATFORMS.filter(
      (p) =>
        !term ||
        p.label.toLowerCase().includes(term) ||
        p.keywords.some((k) => k.includes(term)),
    );
    if (criteria.platforms?.length) {
      const wanted = new Set(criteria.platforms);
      results = results.filter((p) => wanted.has(p.id));
    }
    results = results.slice(0, criteria.limit ?? 20);

    const payload = { query: criteria, count: results.length, results };
    await this.redis.setJson(cacheKey, payload, CACHE_TTL_SECONDS);
    return { ...payload, cached: false };
  }
}
