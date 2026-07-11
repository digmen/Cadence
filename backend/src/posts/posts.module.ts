import { Module } from '@nestjs/common';
import { PostsService } from './posts.service';
import { PostsController } from './posts.controller';
import { PostsScheduler } from './posts.scheduler';
import { MediaService } from './media.service';
import { MediaController } from './media.controller';
import { MetricsService } from './metrics.service';
import { AnalyticsService } from './analytics.service';
import { AccountsModule } from '../accounts/accounts.module';

@Module({
  imports: [AccountsModule],
  controllers: [PostsController, MediaController],
  providers: [PostsService, PostsScheduler, MediaService, MetricsService, AnalyticsService],
  exports: [PostsService],
})
export class PostsModule {}
