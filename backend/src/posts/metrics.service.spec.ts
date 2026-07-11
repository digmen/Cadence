import { MetricsService } from './metrics.service';
import type { PrismaService } from '../prisma/prisma.service';

describe('MetricsService', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it('fetches counts from the public AppView and updates targets', async () => {
    const prisma = {
      postTarget: {
        findMany: jest.fn().mockResolvedValue([
          { id: 't1', externalId: 'at://did/app.bsky.feed.post/1' },
          { id: 't2', externalId: 'at://did/app.bsky.feed.post/2' },
          { id: 't3', externalId: null }, // skipped (no URI)
        ]),
        update: jest.fn().mockResolvedValue({}),
      },
    };
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        posts: [
          { uri: 'at://did/app.bsky.feed.post/1', likeCount: 5, repostCount: 2, replyCount: 1 },
          { uri: 'at://did/app.bsky.feed.post/2', likeCount: 0, repostCount: 0, replyCount: 3 },
        ],
      }),
    });

    const service = new MetricsService(prisma as unknown as PrismaService);
    const updated = await service.refreshForUser('u1');

    expect(updated).toBe(2);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain('app.bsky.feed.getPosts');
    expect(prisma.postTarget.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 't1' },
        data: expect.objectContaining({ likeCount: 5, repostCount: 2, replyCount: 1 }),
      }),
    );
  });
});
