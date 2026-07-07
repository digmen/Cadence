import { Test } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import { AppModule } from '../src/app.module';
import { getProtoPath } from '../src/grpc/proto-path';
import { PrismaService } from '../src/prisma/prisma.service';
import { CryptoService } from '../src/common/crypto/crypto.service';

const GRPC_ADDR = '127.0.0.1:50055';

interface PublisherClient extends grpc.Client {
  SchedulePost(req: unknown, cb: (err: grpc.ServiceError | null, res: { jobId: string; status: string }) => void): void;
  GetStatus(
    req: unknown,
    cb: (err: grpc.ServiceError | null, res: { jobId: string; status: string; detail: string }) => void,
  ): void;
}

/** Requires Postgres + Redis (docker compose up -d). */
describe('gRPC Publisher (e2e)', () => {
  let app: NestFastifyApplication;
  let client: PublisherClient;
  let prisma: PrismaService;
  const email = `grpc_${Date.now()}@cadence.test`;
  let userId = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.GRPC,
      options: { package: 'publisher', protoPath: getProtoPath(), url: GRPC_ADDR },
    });
    await app.init();
    await app.startAllMicroservices();

    prisma = app.get(PrismaService);
    const crypto = app.get(CryptoService);
    const user = await prisma.user.create({ data: { email } });
    userId = user.id;
    await prisma.socialConnection.create({
      data: {
        userId,
        platform: 'x',
        externalAccountId: 'demo',
        displayName: 'Demo',
        accessTokenEncrypted: crypto.encrypt('demo-token'),
        scopes: [],
      },
    });

    const def = protoLoader.loadSync(getProtoPath(), { keepCase: false, defaults: true });
    const proto = grpc.loadPackageDefinition(def) as unknown as {
      publisher: { Publisher: new (a: string, c: grpc.ChannelCredentials) => PublisherClient };
    };
    client = new proto.publisher.Publisher(GRPC_ADDR, grpc.credentials.createInsecure());
  });

  afterAll(async () => {
    client?.close();
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('SchedulePost creates a real post and returns its id + status', async () => {
    const res = await new Promise<{ jobId: string; status: string }>((resolve, reject) => {
      client.SchedulePost(
        { userId, platforms: ['x'], content: 'hello from grpc', scheduledAt: '' },
        (err, r) => (err ? reject(err) : resolve(r)),
      );
    });
    // The 'x' platform uses a stub connector, so publishing fails deterministically (no network).
    expect(res.jobId).toMatch(/.+/);
    expect(res.status).toBe('failed');

    const status = await new Promise<{ jobId: string; status: string; detail: string }>((resolve, reject) => {
      client.GetStatus({ jobId: res.jobId }, (err, r) => (err ? reject(err) : resolve(r)));
    });
    expect(status.jobId).toBe(res.jobId);
    expect(status.detail).toContain('x:');
  });
});
