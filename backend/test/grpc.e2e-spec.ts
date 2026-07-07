import { Test } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import { AppModule } from '../src/app.module';
import { getProtoPath } from '../src/grpc/proto-path';

const GRPC_ADDR = '127.0.0.1:50055';

interface PublisherClient extends grpc.Client {
  SchedulePost(req: unknown, cb: (err: grpc.ServiceError | null, res: { jobId: string; status: string }) => void): void;
  GetStatus(req: unknown, cb: (err: grpc.ServiceError | null, res: { jobId: string; status: string }) => void): void;
}

describe('gRPC Publisher (e2e)', () => {
  let app: NestFastifyApplication;
  let client: PublisherClient;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.GRPC,
      options: { package: 'publisher', protoPath: getProtoPath(), url: GRPC_ADDR },
    });
    await app.init();
    await app.startAllMicroservices();

    const def = protoLoader.loadSync(getProtoPath(), { keepCase: false, defaults: true });
    const proto = grpc.loadPackageDefinition(def) as unknown as {
      publisher: { Publisher: new (a: string, c: grpc.ChannelCredentials) => PublisherClient };
    };
    client = new proto.publisher.Publisher(GRPC_ADDR, grpc.credentials.createInsecure());
  });

  afterAll(async () => {
    client?.close();
    await app.close();
  });

  it('SchedulePost returns a job id and scheduled status', async () => {
    const res = await new Promise<{ jobId: string; status: string }>((resolve, reject) => {
      client.SchedulePost(
        { userId: 'u1', platforms: ['x', 'bluesky'], content: 'hello', scheduledAt: new Date().toISOString() },
        (err, r) => (err ? reject(err) : resolve(r)),
      );
    });
    expect(res.status).toBe('scheduled');
    expect(res.jobId).toMatch(/[0-9a-f-]{36}/);
  });

  it('GetStatus echoes the job id', async () => {
    const res = await new Promise<{ jobId: string; status: string }>((resolve, reject) => {
      client.GetStatus({ jobId: 'job-123' }, (err, r) => (err ? reject(err) : resolve(r)));
    });
    expect(res.jobId).toBe('job-123');
    expect(res.status).toBe('scheduled');
  });
});
