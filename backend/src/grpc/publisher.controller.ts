import { Controller, Logger } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { PostsService } from '../posts/posts.service';

interface SchedulePostRequest {
  userId: string;
  platforms: string[];
  content: string;
  scheduledAt: string;
}
interface SchedulePostResponse {
  jobId: string;
  status: string;
}
interface GetStatusRequest {
  jobId: string;
}
interface GetStatusResponse {
  jobId: string;
  status: string;
  detail: string;
}

/**
 * gRPC entrypoint for programmatic / agent-driven publishing (HTTP/2 transport).
 * Backed by the real PostsService: SchedulePost creates a post (now or scheduled),
 * GetStatus returns its current status.
 */
@Controller()
export class PublisherController {
  private readonly logger = new Logger(PublisherController.name);

  constructor(private readonly posts: PostsService) {}

  @GrpcMethod('Publisher', 'SchedulePost')
  async schedulePost(req: SchedulePostRequest): Promise<SchedulePostResponse> {
    const view = await this.posts.createForPlatforms(req.userId, {
      text: req.content,
      platforms: req.platforms ?? [],
      scheduledAt: req.scheduledAt || undefined,
    });
    this.logger.log(`SchedulePost post=${view.id} user=${req.userId} status=${view.status}`);
    return { jobId: view.id, status: view.status };
  }

  @GrpcMethod('Publisher', 'GetStatus')
  async getStatus(req: GetStatusRequest): Promise<GetStatusResponse> {
    try {
      const view = await this.posts.getStatus(req.jobId);
      const detail = view.targets
        .map((t) => `${t.platform}:${t.status}${t.externalUrl ? ` ${t.externalUrl}` : ''}`)
        .join('; ');
      return { jobId: view.id, status: view.status, detail };
    } catch {
      return { jobId: req.jobId, status: 'unknown', detail: 'Post not found' };
    }
  }
}
