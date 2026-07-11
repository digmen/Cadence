import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PostsService } from './posts.service';
import { MetricsService } from './metrics.service';

/** Publishes scheduled posts (every minute) and refreshes engagement metrics (every 30 min). */
@Injectable()
export class PostsScheduler {
  private readonly logger = new Logger(PostsScheduler.name);
  private publishing = false;
  private refreshing = false;

  constructor(
    private readonly posts: PostsService,
    private readonly metrics: MetricsService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async tick(): Promise<void> {
    if (this.publishing) return; // avoid overlapping runs
    this.publishing = true;
    try {
      const count = await this.posts.publishDue();
      if (count > 0) this.logger.log(`Published ${count} scheduled post(s)`);
    } finally {
      this.publishing = false;
    }
  }

  @Cron(CronExpression.EVERY_30_MINUTES)
  async refreshMetrics(): Promise<void> {
    if (this.refreshing) return;
    this.refreshing = true;
    try {
      const updated = await this.metrics.refreshRecent();
      if (updated > 0) this.logger.log(`Refreshed metrics for ${updated} target(s)`);
    } catch (err) {
      this.logger.warn(`Metrics refresh failed: ${(err as Error).message}`);
    } finally {
      this.refreshing = false;
    }
  }
}
