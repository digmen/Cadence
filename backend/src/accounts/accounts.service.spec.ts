import { NotFoundException } from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { ConnectorRegistry } from './connectors/connector.registry';
import { CryptoService } from '../common/crypto/crypto.service';
import type { AppConfigService } from '../config/app-config.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { RedisService } from '../redis/redis.service';

const crypto = new CryptoService({ get: () => '0'.repeat(64) } as unknown as AppConfigService);
// Registry builds OAuth connectors from config; empty keys keep every platform unconfigured.
const emptyConfig = { get: () => '' } as unknown as AppConfigService;
const redis = { setJson: jest.fn(), getJson: jest.fn(), del: jest.fn() } as unknown as RedisService;

function makePrisma() {
  return {
    socialConnection: {
      findMany: jest.fn(),
      upsert: jest.fn(),
      deleteMany: jest.fn(),
      findFirst: jest.fn(),
    },
  };
}

describe('AccountsService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: AccountsService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new AccountsService(
      prisma as unknown as PrismaService,
      crypto,
      new ConnectorRegistry(emptyConfig),
      redis,
    );
  });

  it('creates a demo connection with an encrypted token when the connector is unconfigured', async () => {
    prisma.socialConnection.upsert.mockImplementation(async ({ create }: { create: Record<string, unknown> }) => ({
      id: 'c1',
      createdAt: new Date(),
      expiresAt: null,
      ...create,
    }));

    const res = await service.connect('u1', 'x');
    expect(res.mode).toBe('demo');

    const arg = prisma.socialConnection.upsert.mock.calls[0][0];
    const stored = arg.create.accessTokenEncrypted as string;
    // token is encrypted at rest, and decrypts back to a demo token
    expect(stored).not.toContain('demo-token');
    expect(crypto.decrypt(stored)).toMatch(/^demo-token-/);
    if (res.mode === 'demo') {
      expect(res.connection.demo).toBe(true);
      expect(res.connection.platform).toBe('x');
    }
  });

  it('lists connections without exposing tokens', async () => {
    prisma.socialConnection.findMany.mockResolvedValue([
      {
        id: 'c1',
        platform: 'bluesky',
        displayName: 'Demo account',
        externalAccountId: 'demo',
        accessTokenEncrypted: 'secret',
        refreshTokenEncrypted: null,
        expiresAt: null,
        scopes: [],
        userId: 'u1',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    const list = await service.list('u1');
    expect(list[0]).not.toHaveProperty('accessTokenEncrypted');
    expect(list[0].demo).toBe(true);
  });

  it('disconnect throws NotFound when nothing was deleted', async () => {
    prisma.socialConnection.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.disconnect('u1', 'missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('getAccessToken decrypts the stored token', async () => {
    const enc = crypto.encrypt('real-token');
    prisma.socialConnection.findFirst.mockResolvedValue({ accessTokenEncrypted: enc });
    await expect(service.getAccessToken('u1', 'c1')).resolves.toBe('real-token');
  });

  it('available annotates the catalog with connected + configured flags', async () => {
    prisma.socialConnection.findMany.mockResolvedValue([{ platform: 'x' }]);
    const avail = await service.available('u1');
    const x = avail.find((p) => p.id === 'x');
    expect(x?.connected).toBe(true);
    expect(x?.configured).toBe(false); // stub connectors are unconfigured
  });
});
