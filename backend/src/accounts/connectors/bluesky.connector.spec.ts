import { BlueskyConnector } from './bluesky.connector';
import type { OAuthTokens } from './social-connector.interface';

function jsonResponse(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe('BlueskyConnector', () => {
  const connector = new BlueskyConnector();
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it('connects with a handle + app password', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, { did: 'did:plc:abc', handle: 'alice.bsky.social', accessJwt: 'a', refreshJwt: 'r' }),
    );
    const tokens = await connector.connectWithPassword('@alice.bsky.social', 'app-pw');
    expect(tokens).toMatchObject({
      externalAccountId: 'did:plc:abc',
      displayName: 'alice.bsky.social',
      accessToken: 'a',
      refreshToken: 'r',
    });
    // strips the leading @ before sending
    const sentBody = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string);
    expect(sentBody.identifier).toBe('alice.bsky.social');
  });

  it('rejects invalid credentials', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(401, { error: 'AuthenticationRequired' }));
    await expect(connector.connectWithPassword('alice', 'bad')).rejects.toThrow(/Invalid Bluesky/);
  });

  it('publishes a post and builds the public URL', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, { uri: 'at://did:plc:abc/app.bsky.feed.post/3kabc', cid: 'bafy123' }),
    );
    const tokens: OAuthTokens = {
      externalAccountId: 'did:plc:abc',
      displayName: 'alice.bsky.social',
      accessToken: 'a',
      refreshToken: 'r',
    };
    const result = await connector.publish(tokens, { content: 'hello world' });
    // externalId is the AT-URI (used later for metrics via app.bsky.feed.getPosts).
    expect(result.externalId).toBe('at://did:plc:abc/app.bsky.feed.post/3kabc');
    expect(result.externalUrl).toBe('https://bsky.app/profile/alice.bsky.social/post/3kabc');
  });

  it('uploads image blobs and embeds them in the post', async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(200, { blob: { $type: 'blob', ref: { $link: 'blobcid' }, mimeType: 'image/png', size: 10 } }),
      ) // uploadBlob
      .mockResolvedValueOnce(jsonResponse(200, { uri: 'at://did/app.bsky.feed.post/3kimg', cid: 'cidimg' })); // createRecord
    const tokens: OAuthTokens = {
      externalAccountId: 'did:plc:abc',
      displayName: 'alice.bsky.social',
      accessToken: 'a',
      refreshToken: 'r',
    };
    const result = await connector.publish(tokens, {
      content: 'with image',
      media: [{ data: Buffer.from([1, 2, 3]), mimeType: 'image/png', altText: 'pic', kind: 'image' }],
    });
    expect(result.externalId).toBe('at://did/app.bsky.feed.post/3kimg');
    // uploadBlob then createRecord
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain('com.atproto.repo.uploadBlob');
    const record = JSON.parse((fetchMock.mock.calls[1][1] as RequestInit).body as string).record;
    expect(record.embed.$type).toBe('app.bsky.embed.images');
    expect(record.embed.images[0].alt).toBe('pic');
  });

  it('refreshes the session on 401 and retries, returning rotated tokens', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401, { error: 'ExpiredToken' })) // createRecord fails
      .mockResolvedValueOnce(jsonResponse(200, { accessJwt: 'a2', refreshJwt: 'r2', did: 'x', handle: 'y' })) // refresh
      .mockResolvedValueOnce(jsonResponse(200, { uri: 'at://did/app.bsky.feed.post/3kxyz', cid: 'cid2' })); // retry
    const tokens: OAuthTokens = {
      externalAccountId: 'did:plc:abc',
      displayName: 'alice.bsky.social',
      accessToken: 'expired',
      refreshToken: 'r',
    };
    const result = await connector.publish(tokens, { content: 'hi' });
    expect(result.externalId).toBe('at://did/app.bsky.feed.post/3kxyz');
    expect(result.updatedTokens).toEqual({ accessToken: 'a2', refreshToken: 'r2' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('refreshes when uploadBlob returns ExpiredToken as HTTP 400 (not 401), then retries the whole post', async () => {
    // This is the exact failure the user hit: an image post where the access token had expired and
    // Bluesky signalled it with HTTP 400 { error: "ExpiredToken" } from uploadBlob.
    fetchMock
      .mockResolvedValueOnce(jsonResponse(400, { error: 'ExpiredToken', message: 'Token has expired' })) // uploadBlob 400
      .mockResolvedValueOnce(jsonResponse(200, { accessJwt: 'a2', refreshJwt: 'r2', did: 'x', handle: 'y' })) // refresh
      .mockResolvedValueOnce(
        jsonResponse(200, { blob: { $type: 'blob', ref: { $link: 'blobcid' }, mimeType: 'image/png', size: 3 } }),
      ) // uploadBlob retry
      .mockResolvedValueOnce(jsonResponse(200, { uri: 'at://did/app.bsky.feed.post/3kok', cid: 'cid3' })); // createRecord
    const tokens: OAuthTokens = {
      externalAccountId: 'did:plc:abc',
      displayName: 'alice.bsky.social',
      accessToken: 'expired',
      refreshToken: 'r',
    };
    const result = await connector.publish(tokens, {
      content: 'my second post',
      media: [{ data: Buffer.from([1, 2, 3]), mimeType: 'image/png', altText: 'ava', kind: 'image' }],
    });
    expect(result.externalId).toBe('at://did/app.bsky.feed.post/3kok');
    expect(result.updatedTokens).toEqual({ accessToken: 'a2', refreshToken: 'r2' });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('does not refresh/retry on a genuine non-auth 400 (e.g. bad request)', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(400, { error: 'InvalidRequest', message: 'nope' }));
    const tokens: OAuthTokens = {
      externalAccountId: 'did:plc:abc',
      displayName: 'alice.bsky.social',
      accessToken: 'a',
      refreshToken: 'r',
    };
    await expect(connector.publish(tokens, { content: 'hi' })).rejects.toThrow(/InvalidRequest|400/);
    expect(fetchMock).toHaveBeenCalledTimes(1); // no refresh, no retry
  });
});
