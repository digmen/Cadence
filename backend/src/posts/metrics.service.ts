import { Injectable, Logger } from '@nestjs/common';
import type { PostTarget } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const PUBLIC_APPVIEW = 'https://public.api.bsky.app';
const BATCH = 25;

interface AppViewPost {
  uri: string;
  likeCount?: number;
  repostCount?: number;
  replyCount?: number;
}

/**
 * Refreshes engagement metrics for published posts. Bluesky exposes counts via the public AppView
 * (app.bsky.feed.getPosts) with no auth required, keyed by AT-URI (stored in PostTarget.externalId).
 */
@Injectable()
export class MetricsService {
  private readonly logger = new Logger(MetricsService.name);

  constructor(private readonly prisma: PrismaService) {}

  private async fetchCounts(uris: string[]): Promise<Map<string, AppViewPost>> {
    const map = new Map<string, AppViewPost>();
    for (let i = 0; i < uris.length; i += BATCH) {
      const chunk = uris.slice(i, i + BATCH);
      const qs = chunk.map((u) => `uris=${encodeURIComponent(u)}`).join('&');
      try {
        const res = await fetch(`${PUBLIC_APPVIEW}/xrpc/app.bsky.feed.getPosts?${qs}`);
        if (!res.ok) {
          this.logger.warn(`getPosts failed (${res.status})`);
          continue;
        }
        const json = (await res.json()) as { posts?: AppViewPost[] };
        for (const p of json.posts ?? []) map.set(p.uri, p);
      } catch (err) {
        this.logger.warn(`getPosts error: ${(err as Error).message}`);
      }
    }
    return map;
  }

  private async refreshTargets(targets: Pick<PostTarget, 'id' | 'externalId'>[]): Promise<number> {
    const withUri = targets.filter(
      (t): t is Pick<PostTarget, 'id' | 'externalId'> & { externalId: string } =>
        !!t.externalId && t.externalId.startsWith('at://'),
    );
    if (withUri.length === 0) return 0;

    const counts = await this.fetchCounts(withUri.map((t) => t.externalId));
    const now = new Date();
    let updated = 0;
    for (const t of withUri) {
      const c = counts.get(t.externalId);
      if (!c) continue;
      await this.prisma.postTarget.update({
        where: { id: t.id },
        data: {
          likeCount: c.likeCount ?? 0,
          repostCount: c.repostCount ?? 0,
          replyCount: c.replyCount ?? 0,
          metricsAt: now,
        },
      });
      updated += 1;
    }
    return updated;
  }

  /** Refresh metrics for one user's published Bluesky targets. Returns how many were updated. */
  async refreshForUser(userId: string): Promise<number> {
    const targets = await this.prisma.postTarget.findMany({
      where: { platform: 'bluesky', status: 'published', post: { userId } },
      select: { id: true, externalId: true },
    });
    return this.refreshTargets(targets);
  }

  /** Cron path: refresh metrics for recently-published posts across all users. */
  async refreshRecent(days = 14): Promise<number> {
    const since = new Date(Date.now() - days * 86_400_000);
    const targets = await this.prisma.postTarget.findMany({
      where: {
        platform: 'bluesky',
        status: 'published',
        publishedAt: { gte: since },
      },
      select: { id: true, externalId: true },
    });
    return this.refreshTargets(targets);
  }
}
