/**
 * Typed client for the Cadence API. Search uses the HTTP QUERY method (body-carrying,
 * replaces GET-with-body). Auth relies on httpOnly cookies, so every call sends credentials.
 *
 * By default `API_URL` is EMPTY → calls are **same-origin** and get proxied to the backend by
 * Next.js `rewrites()` (see next.config.ts). Same-origin means the browser never issues a CORS
 * preflight, which permanently kills the whole class of "Method DELETE/QUERY not allowed" and
 * IPv4-vs-IPv6-loopback preflight failures. Set NEXT_PUBLIC_API_URL to an absolute origin only
 * for deployments where the frontend and backend live on different hosts.
 */
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '';

export interface PublicUser {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  locale: string;
  /** Soft free-trial end (ISO). Display-only — nothing is locked when it passes. */
  trialEndsAt: string;
}

export interface ReferralSummary {
  code: string;
  referralCount: number;
  bonusDays: number;
  bonusCap: number;
  trialEndsAt: string;
  shareBonusClaimed: boolean;
  hasBluesky: boolean;
}

export interface ProviderStatus {
  google: boolean;
  github: boolean;
  facebook: boolean;
}

export interface SocialAccount {
  id: string;
  platform: string;
  displayName: string | null;
  externalAccountId: string;
  demo: boolean;
  expiresAt: string | null;
  createdAt: string;
}

export interface AvailablePlatform {
  id: string;
  label: string;
  connected: boolean;
  configured: boolean;
  mode: 'credentials' | 'oauth' | 'demo';
}

export interface PlatformSearchResult {
  query: Record<string, unknown>;
  count: number;
  results: { id: string; label: string; keywords: string[] }[];
  cached: boolean;
}

export type PostStatus = 'draft' | 'scheduled' | 'publishing' | 'published' | 'failed';

export interface MediaView {
  id: string;
  kind: string;
  mimeType: string;
  url: string;
  altText: string | null;
}

export interface PostTargetView {
  id: string;
  platform: string;
  status: PostStatus;
  externalUrl: string | null;
  error: string | null;
  publishedAt: string | null;
  likeCount: number | null;
  repostCount: number | null;
  replyCount: number | null;
}
export interface PostView {
  id: string;
  text: string;
  status: PostStatus;
  scheduledAt: string | null;
  createdAt: string;
  targets: PostTargetView[];
  media: MediaView[];
}

export interface AnalyticsResponse {
  range: number;
  totals: { posts: number; published: number; likes: number; reposts: number; replies: number };
  heatmap: { date: string; count: number }[];
  series: { date: string; likes: number; reposts: number; replies: number }[];
}

/** Absolute URL for a media resource returned as a root-relative path (e.g. /posts/media/:id/raw). */
export function mediaSrc(url: string): string {
  return url.startsWith('http') ? url : `${API_URL}${url}`;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * One-time access-token refresh, de-duplicated across concurrent 401s. The short-lived `pp_access`
 * cookie (15 min) expires while `pp_refresh` is still valid; without this, any mutation fired after
 * expiry (e.g. disconnecting an account) would fail with a hard 401. We refresh once and retry.
 */
let refreshInFlight: Promise<boolean> | null = null;
function refreshAccessToken(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_URL}/auth/refresh`, { method: 'POST', credentials: 'include' })
      .then((r) => r.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

async function parseError(res: Response): Promise<ApiError> {
  let message = res.statusText;
  try {
    const data = (await res.json()) as { message?: string };
    if (data?.message) message = data.message;
  } catch {
    /* non-JSON error body */
  }
  return new ApiError(res.status, message);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  // Only advertise a JSON content-type when we actually send a body. Fastify rejects a request
  // that declares `application/json` but has an empty body ("Body cannot be empty…", HTTP 400),
  // which would break no-body calls like DELETE /accounts/:id, POST /auth/logout, etc.
  const headers: Record<string, string> = { ...(init?.headers as Record<string, string> | undefined) };
  if (init?.body != null && !('content-type' in headers)) {
    headers['content-type'] = 'application/json';
  }
  const send = () =>
    fetch(`${API_URL}${path}`, {
      ...init,
      credentials: 'include',
      headers,
    });

  let res = await send();
  // Transparent recovery from an expired access token: refresh once, then retry the original call.
  // Exclude ONLY the session-establishing endpoints (a 401 there is legitimate and must not loop);
  // crucially, /auth/me IS included, so a reload with an expired access token silently refreshes
  // instead of bouncing the user to /login.
  const noRefresh =
    path === '/auth/refresh' || path === '/auth/login' || path === '/auth/register';
  if (res.status === 401 && !noRefresh) {
    if (await refreshAccessToken()) res = await send();
  }
  if (!res.ok) throw await parseError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  // ── Auth ──
  me: () => request<{ user: PublicUser }>('/auth/me'),
  login: (body: { email: string; password: string }) =>
    request<{ user: PublicUser }>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body: { email: string; password: string; name?: string; locale?: string; ref?: string }) =>
    request<{ user: PublicUser }>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
  /** Silently rotate the access token (deduped with the on-401 refresh). Returns true on success. */
  refresh: () => refreshAccessToken(),
  providers: () => request<ProviderStatus>('/auth/providers'),
  oauthUrl: (provider: 'google' | 'github' | 'facebook') => `${API_URL}/auth/${provider}`,

  // ── Accounts ──
  listAccounts: () => request<SocialAccount[]>('/accounts'),
  availablePlatforms: () => request<AvailablePlatform[]>('/accounts/available'),
  connect: (platform: string) =>
    request<{ mode: string; connection?: SocialAccount; authorizationUrl?: string; platform?: string }>(
      '/accounts/connect',
      { method: 'POST', body: JSON.stringify({ platform }) },
    ),
  connectBluesky: (body: { identifier: string; appPassword: string }) =>
    request<SocialAccount>('/accounts/bluesky/connect', { method: 'POST', body: JSON.stringify(body) }),
  disconnect: (id: string) => request<{ ok: boolean }>(`/accounts/${id}`, { method: 'DELETE' }),

  // ── Posts ──
  listPosts: () => request<PostView[]>('/posts'),
  createPost: (body: {
    text: string;
    connectionIds: string[];
    scheduledAt?: string;
    publishNow?: boolean;
    mediaIds?: string[];
  }) => request<PostView>('/posts', { method: 'POST', body: JSON.stringify(body) }),
  publishPost: (id: string) => request<PostView>(`/posts/${id}/publish`, { method: 'POST' }),

  // ── Media ──
  uploadMedia: async (file: File, alt?: string): Promise<MediaView> => {
    const send = () => {
      // Rebuild the FormData per attempt — a body stream can only be consumed once.
      const form = new FormData();
      if (alt) form.append('alt', alt);
      form.append('file', file);
      return fetch(`${API_URL}/posts/media`, { method: 'POST', credentials: 'include', body: form });
    };
    let res = await send();
    if (res.status === 401 && (await refreshAccessToken())) res = await send();
    if (!res.ok) throw await parseError(res);
    return (await res.json()) as MediaView;
  },

  // ── Analytics ──
  analytics: (range?: number) =>
    request<AnalyticsResponse>(`/posts/analytics${range ? `?range=${range}` : ''}`),
  refreshMetrics: () => request<{ updated: number }>('/posts/metrics/refresh', { method: 'POST' }),

  // ── Referrals / trial ──
  referrals: () => request<ReferralSummary>('/referrals'),
  shareReferral: () => request<ReferralSummary>('/referrals/share', { method: 'POST' }),

  // ── Search (HTTP QUERY method) ──
  searchPlatforms: (criteria: { q?: string; platforms?: string[]; limit?: number }) =>
    request<PlatformSearchResult>('/search', {
      method: 'QUERY',
      body: JSON.stringify(criteria),
    }),
};
