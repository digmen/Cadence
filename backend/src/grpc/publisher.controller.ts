import { Controller, Logger } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { randomUUID } from 'node:crypto';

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
 * STUB: accepts requests and echoes a job id. Real implementation should enqueue the job
 * to a worker that calls the platform connectors — see .claude/skills/add-social-connector.
 */
@Controller()
export class PublisherController {
  private readonly logger = new Logger(PublisherController.name);

  @GrpcMethod('Publisher', 'SchedulePost')
  schedulePost(req: SchedulePostRequest): SchedulePostResponse {
    const jobId = randomUUID();
    this.logger.log(
      `SchedulePost job=${jobId} user=${req.userId} platforms=[${(req.platforms ?? []).join(',')}]`,
    );
    return { jobId, status: 'scheduled' };
  }

  @GrpcMethod('Publisher', 'GetStatus')
  getStatus(req: GetStatusRequest): GetStatusResponse {
    // STUB: no persistence yet — report a deterministic placeholder.
    return { jobId: req.jobId, status: 'scheduled', detail: 'Stub publisher — no worker attached yet.' };
  }
}
