/**
 * Typed client for the Cadence API. Search uses the HTTP QUERY method (body-carrying,
 * replaces GET-with-body). Auth relies on httpOnly cookies, so every call sends credentials.
 */
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export interface PublicUser {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  locale: string;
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
}

export interface PlatformSearchResult {
  query: Record<string, unknown>;
  count: number;
  results: { id: string; label: string; keywords: string[] }[];
  cached: boolean;
}

export type PostStatus = 'draft' | 'scheduled' | 'publishing' | 'published' | 'failed';

export interface PostTargetView {
  id: string;
  platform: string;
  status: PostStatus;
  externalUrl: string | null;
  error: string | null;
  publishedAt: string | null;
}
export interface PostView {
  id: string;
  text: string;
  status: PostStatus;
  scheduledAt: string | null;
  createdAt: string;
  targets: PostTargetView[];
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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    let message = res.statusText;
    try {
      const data = (await res.json()) as { message?: string };
      if (data?.message) message = data.message;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  // ── Auth ──
  me: () => request<{ user: PublicUser }>('/auth/me'),
  login: (body: { email: string; password: string }) =>
    request<{ user: PublicUser }>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body: { email: string; password: string; name?: string; locale?: string }) =>
    request<{ user: PublicUser }>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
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
  createPost: (body: { text: string; connectionIds: string[]; scheduledAt?: string; publishNow?: boolean }) =>
    request<PostView>('/posts', { method: 'POST', body: JSON.stringify(body) }),
  publishPost: (id: string) => request<PostView>(`/posts/${id}/publish`, { method: 'POST' }),

  // ── Search (HTTP QUERY method) ──
  searchPlatforms: (criteria: { q?: string; platforms?: string[]; limit?: number }) =>
    request<PlatformSearchResult>('/search', {
      method: 'QUERY',
      body: JSON.stringify(criteria),
    }),
};
