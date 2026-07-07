import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PostsService } from './posts.service';

/** Publishes scheduled posts whose time has arrived, once a minute. */
@Injectable()
export class PostsScheduler {
  private readonly logger = new Logger(PostsScheduler.name);
  private running = false;

  constructor(private readonly posts: PostsService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async tick(): Promise<void> {
    if (this.running) return; // avoid overlapping runs
    this.running = true;
    try {
      const count = await this.posts.publishDue();
      if (count > 0) this.logger.log(`Published ${count} scheduled post(s)`);
    } finally {
      this.running = false;
    }
  }
}
