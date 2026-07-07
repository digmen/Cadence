import type { Platform } from '@prisma/client';

export interface PlatformInfo {
  id: Platform;
  label: string;
  keywords: string[];
}

/** Catalog of supported social platforms — shared by search and account connectors. */
export const PLATFORMS: PlatformInfo[] = [
  { id: 'instagram', label: 'Instagram', keywords: ['photo', 'reels', 'stories', 'meta'] },
  { id: 'x', label: 'X', keywords: ['twitter', 'tweet', 'post'] },
  { id: 'linkedin', label: 'LinkedIn', keywords: ['professional', 'business', 'network'] },
  { id: 'tiktok', label: 'TikTok', keywords: ['video', 'short', 'reels'] },
  { id: 'youtube', label: 'YouTube', keywords: ['video', 'shorts', 'google'] },
  { id: 'facebook', label: 'Facebook', keywords: ['meta', 'page', 'post'] },
  { id: 'threads', label: 'Threads', keywords: ['meta', 'text', 'instagram'] },
  { id: 'bluesky', label: 'Bluesky', keywords: ['atproto', 'decentralized', 'post'] },
];

export const PLATFORM_IDS = PLATFORMS.map((p) => p.id);
