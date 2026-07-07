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
    expect(result.externalId).toBe('bafy123');
    expect(result.externalUrl).toBe('https://bsky.app/profile/alice.bsky.social/post/3kabc');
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
    expect(result.externalId).toBe('cid2');
    expect(result.updatedTokens).toEqual({ accessToken: 'a2', refreshToken: 'r2' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
