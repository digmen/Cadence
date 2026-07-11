import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { PostsService } from './posts.service';
import { MetricsService } from './metrics.service';
import { AnalyticsService } from './analytics.service';
import { CreatePostDto } from './dto/create-post.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/strategies/jwt.strategy';

@Controller('posts')
@UseGuards(JwtAuthGuard)
export class PostsController {
  constructor(
    private readonly posts: PostsService,
    private readonly metrics: MetricsService,
    private readonly analytics: AnalyticsService,
  ) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.posts.list(user.userId);
  }

  @Get('analytics')
  getAnalytics(@CurrentUser() user: AuthUser, @Query('range') range?: string) {
    const days = range ? Number(range) : undefined;
    return this.analytics.forUser(user.userId, Number.isFinite(days) ? days : undefined);
  }

  @Post('metrics/refresh')
  async refreshMetrics(@CurrentUser() user: AuthUser) {
    const updated = await this.metrics.refreshForUser(user.userId);
    return { updated };
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreatePostDto) {
    return this.posts.create(user.userId, dto);
  }

  @Post(':id/publish')
  publish(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.posts.publishForUser(user.userId, id);
  }
}
