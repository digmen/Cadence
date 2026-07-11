import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface AnalyticsResponse {
  range: number;
  totals: { posts: number; published: number; likes: number; reposts: number; replies: number };
  heatmap: { date: string; count: number }[];
  series: { date: string; likes: number; reposts: number; replies: number }[];
}

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * Aggregates posting activity + engagement for the CRM dashboard. Activity (heatmap) counts posts
 * per day; the engagement series attributes each post's current metrics to its posting day.
 */
@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async forUser(userId: string, days = 180): Promise<AnalyticsResponse> {
    const range = Math.min(Math.max(days, 7), 366);
    const since = new Date(Date.now() - (range - 1) * 86_400_000);
    since.setUTCHours(0, 0, 0, 0);

    const posts = await this.prisma.post.findMany({
      where: { userId, createdAt: { gte: since } },
      include: { targets: true },
      orderBy: { createdAt: 'asc' },
    });

    // Pre-seed every day in range so the heatmap/series are continuous.
    const dayCount = new Map<string, number>();
    const dayEng = new Map<string, { likes: number; reposts: number; replies: number }>();
    for (let i = 0; i < range; i += 1) {
      const d = new Date(since.getTime() + i * 86_400_000);
      const key = ymd(d);
      dayCount.set(key, 0);
      dayEng.set(key, { likes: 0, reposts: 0, replies: 0 });
    }

    const totals = { posts: 0, published: 0, likes: 0, reposts: 0, replies: 0 };

    for (const p of posts) {
      const key = ymd(p.createdAt);
      if (dayCount.has(key)) dayCount.set(key, (dayCount.get(key) ?? 0) + 1);
      totals.posts += 1;
      if (p.status === 'published') totals.published += 1;

      const eng = dayEng.get(key);
      for (const t of p.targets) {
        const likes = t.likeCount ?? 0;
        const reposts = t.repostCount ?? 0;
        const replies = t.replyCount ?? 0;
        totals.likes += likes;
        totals.reposts += reposts;
        totals.replies += replies;
        if (eng) {
          eng.likes += likes;
          eng.reposts += reposts;
          eng.replies += replies;
        }
      }
    }

    const heatmap = [...dayCount.entries()].map(([date, count]) => ({ date, count }));
    const series = [...dayEng.entries()].map(([date, e]) => ({ date, ...e }));
    return { range, totals, heatmap, series };
  }
}
