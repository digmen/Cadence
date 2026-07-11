import { api, ApiError } from './api';

type MockRes = { ok: boolean; status: number; statusText?: string; body?: unknown };
function res({ ok, status, statusText = '', body }: MockRes): Response {
  return {
    ok,
    status,
    statusText,
    json: async () => body ?? {},
  } as unknown as Response;
}

describe('api client — refresh on 401', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it('refreshes the token once on 401 and retries the original request', async () => {
    fetchMock
      .mockResolvedValueOnce(res({ ok: false, status: 401 })) // original DELETE → expired
      .mockResolvedValueOnce(res({ ok: true, status: 200 })) // /auth/refresh
      .mockResolvedValueOnce(res({ ok: true, status: 200, body: { ok: true } })); // retry

    const out = await api.disconnect('acc1');
    expect(out).toEqual({ ok: true });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    const urls = fetchMock.mock.calls.map((c) => c[0] as string);
    expect(urls[0]).toBe('/accounts/acc1');
    expect(urls[1]).toBe('/auth/refresh');
    expect(urls[2]).toBe('/accounts/acc1');
  });

  it('does not attempt refresh for session-establishing /auth endpoints (no recursion)', async () => {
    fetchMock.mockResolvedValueOnce(res({ ok: false, status: 401, body: { message: 'bad creds' } }));

    await expect(api.login({ email: 'a@b.c', password: 'x' })).rejects.toBeInstanceOf(ApiError);
    // Exactly one call — no /auth/refresh follow-up.
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('DOES refresh on 401 for /auth/me so a reload with an expired access token stays logged in', async () => {
    fetchMock
      .mockResolvedValueOnce(res({ ok: false, status: 401 })) // /auth/me — access expired
      .mockResolvedValueOnce(res({ ok: true, status: 200 })) // /auth/refresh
      .mockResolvedValueOnce(res({ ok: true, status: 200, body: { user: { id: 'u1' } } })); // retry /auth/me

    const out = await api.me();
    expect(out).toEqual({ user: { id: 'u1' } });
    const urls = fetchMock.mock.calls.map((c) => c[0] as string);
    expect(urls).toEqual(['/auth/me', '/auth/refresh', '/auth/me']);
  });

  it('propagates the 401 when the refresh itself fails', async () => {
    fetchMock
      .mockResolvedValueOnce(res({ ok: false, status: 401 })) // original
      .mockResolvedValueOnce(res({ ok: false, status: 401 })); // refresh fails

    await expect(api.listAccounts()).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(2); // original + refresh, no retry
  });
});

describe('api client — Content-Type only when a body is sent', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  const headersOf = (call: unknown[]) =>
    ((call[1] as RequestInit).headers ?? {}) as Record<string, string>;

  it('omits content-type on a no-body DELETE (avoids Fastify empty-JSON-body 400)', async () => {
    fetchMock.mockResolvedValueOnce(res({ ok: true, status: 200, body: { ok: true } }));
    await api.disconnect('acc1');
    const h = headersOf(fetchMock.mock.calls[0]);
    expect(h['content-type']).toBeUndefined();
  });

  it('omits content-type on a no-body POST (logout)', async () => {
    fetchMock.mockResolvedValueOnce(res({ ok: true, status: 200, body: { ok: true } }));
    await api.logout();
    const h = headersOf(fetchMock.mock.calls[0]);
    expect(h['content-type']).toBeUndefined();
  });

  it('sends content-type: application/json when there IS a body', async () => {
    fetchMock.mockResolvedValueOnce(res({ ok: true, status: 200, body: { id: 'p1' } }));
    await api.createPost({ text: 'hi', connectionIds: ['a1'], publishNow: true });
    const call = fetchMock.mock.calls[0];
    expect((call[1] as RequestInit).body).toContain('hi');
    expect(headersOf(call)['content-type']).toBe('application/json');
  });
});
