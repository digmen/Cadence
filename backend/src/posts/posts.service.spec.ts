import { PostsService } from './posts.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { AccountsService } from '../accounts/accounts.service';
import type { ConnectorRegistry } from '../accounts/connectors/connector.registry';
import type { MediaService } from './media.service';

function makeDeps() {
  const prisma = {
    socialConnection: { findMany: jest.fn() },
    post: { create: jest.fn(), findUnique: jest.fn(), findFirst: jest.fn(), findMany: jest.fn(), update: jest.fn() },
    postTarget: { update: jest.fn(), findMany: jest.fn() },
  };
  const publish = jest.fn();
  const accounts = {
    getPublishContext: jest.fn().mockResolvedValue({ platform: 'bluesky', tokens: { accessToken: 'a' } }),
    persistRotatedTokens: jest.fn(),
  };
  const registry = { get: jest.fn().mockReturnValue({ publish }) };
  const media = {
    loadForPublish: jest.fn().mockResolvedValue([]),
    attachToPost: jest.fn(),
    toView: jest.fn((m: unknown) => m),
  };
  const service = new PostsService(
    prisma as unknown as PrismaService,
    accounts as unknown as AccountsService,
    registry as unknown as ConnectorRegistry,
    media as unknown as MediaService,
  );
  return { prisma, publish, accounts, registry, media, service };
}

describe('PostsService', () => {
  it('schedules a future post without publishing', async () => {
    const { prisma, publish, service } = makeDeps();
    prisma.socialConnection.findMany.mockResolvedValue([{ id: 'c1', platform: 'bluesky' }]);
    prisma.post.create.mockResolvedValue({
      id: 'p1',
      text: 'later',
      status: 'scheduled',
      scheduledAt: new Date(Date.now() + 3600_000),
      createdAt: new Date(),
      targets: [{ id: 't1', platform: 'bluesky', status: 'scheduled', externalUrl: null, error: null, publishedAt: null }],
      media: [],
    });

    const view = await service.create('u1', {
      text: 'later',
      connectionIds: ['c1'],
      scheduledAt: new Date(Date.now() + 3600_000).toISOString(),
    });

    expect(view.status).toBe('scheduled');
    expect(publish).not.toHaveBeenCalled();
  });

  it('rejects connections the user does not own', async () => {
    const { prisma, service } = makeDeps();
    prisma.socialConnection.findMany.mockResolvedValue([]); // none found
    await expect(service.create('u1', { text: 'hi', connectionIds: ['x'] })).rejects.toThrow(
      /connections were not found/,
    );
  });

  it('publishes a post and records the external URL', async () => {
    const { prisma, publish, accounts, service } = makeDeps();
    const loaded = {
      id: 'p1',
      userId: 'u1',
      text: 'hello',
      status: 'draft',
      scheduledAt: null,
      createdAt: new Date(),
      targets: [{ id: 't1', connectionId: 'c1', platform: 'bluesky', status: 'draft' }],
    };
    prisma.post.findUnique
      .mockResolvedValueOnce(loaded) // load in publishPost
      .mockResolvedValueOnce({
        ...loaded,
        status: 'published',
        targets: [{ id: 't1', platform: 'bluesky', status: 'published', externalUrl: 'https://bsky.app/x', error: null, publishedAt: new Date() }],
        media: [],
      }); // view()
    publish.mockResolvedValue({ externalId: 'cid', externalUrl: 'https://bsky.app/x', updatedTokens: { accessToken: 'a2' } });
    prisma.postTarget.findMany.mockResolvedValue([{ status: 'published' }]);

    const view = await service.publishPost('p1');

    expect(view.status).toBe('published');
    expect(view.targets[0].externalUrl).toBe('https://bsky.app/x');
    expect(accounts.persistRotatedTokens).toHaveBeenCalledWith('c1', { accessToken: 'a2' });
    expect(prisma.post.update).toHaveBeenCalledWith({ where: { id: 'p1' }, data: { status: 'published' } });
  });

  it('marks the post failed when publishing throws', async () => {
    const { prisma, publish, service } = makeDeps();
    const loaded = {
      id: 'p1',
      userId: 'u1',
      text: 'hello',
      status: 'draft',
      scheduledAt: null,
      createdAt: new Date(),
      targets: [{ id: 't1', connectionId: 'c1', platform: 'bluesky', status: 'draft' }],
    };
    prisma.post.findUnique
      .mockResolvedValueOnce(loaded)
      .mockResolvedValueOnce({ ...loaded, status: 'failed', targets: [{ id: 't1', platform: 'bluesky', status: 'failed', externalUrl: null, error: 'boom', publishedAt: null }], media: [] });
    publish.mockRejectedValue(new Error('boom'));
    prisma.postTarget.findMany.mockResolvedValue([{ status: 'failed' }]);

    const view = await service.publishPost('p1');
    expect(view.status).toBe('failed');
    expect(prisma.postTarget.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'failed', error: 'boom' }) }),
    );
  });

  it('publishDue publishes each due post', async () => {
    const { prisma, service } = makeDeps();
    prisma.post.findMany.mockResolvedValue([{ id: 'p1' }, { id: 'p2' }]);
    const spy = jest.spyOn(service, 'publishPost').mockResolvedValue({} as never);
    const count = await service.publishDue();
    expect(count).toBe(2);
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
