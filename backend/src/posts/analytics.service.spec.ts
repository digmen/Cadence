import { AnalyticsService } from './analytics.service';
import type { PrismaService } from '../prisma/prisma.service';

describe('AnalyticsService', () => {
  it('aggregates totals, a continuous heatmap and an engagement series', async () => {
    const today = new Date();
    const prisma = {
      post: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'p1',
            createdAt: today,
            status: 'published',
            targets: [{ likeCount: 4, repostCount: 1, replyCount: 2 }],
          },
          {
            id: 'p2',
            createdAt: today,
            status: 'failed',
            targets: [{ likeCount: null, repostCount: null, replyCount: null }],
          },
        ]),
      },
    };

    const service = new AnalyticsService(prisma as unknown as PrismaService);
    const res = await service.forUser('u1', 30);

    expect(res.range).toBe(30);
    expect(res.totals.posts).toBe(2);
    expect(res.totals.published).toBe(1);
    expect(res.totals.likes).toBe(4);
    expect(res.totals.replies).toBe(2);
    // continuous day buckets for the whole range
    expect(res.heatmap).toHaveLength(30);
    expect(res.series).toHaveLength(30);
    // today's bucket carries the two posts + their engagement
    const key = today.toISOString().slice(0, 10);
    expect(res.heatmap.find((d) => d.date === key)?.count).toBe(2);
    expect(res.series.find((d) => d.date === key)?.likes).toBe(4);
  });
});
