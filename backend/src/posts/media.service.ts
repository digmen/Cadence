import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { PostMedia } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfigService } from '../config/app-config.service';
import type { PublishMedia } from '../accounts/connectors/social-connector.interface';

/** Accepted image types + the extension we persist them under. Bluesky blobs must be ≤ ~976 KB. */
const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};
export const MAX_IMAGE_BYTES = 976 * 1024; // Bluesky per-blob limit
export const MAX_MEDIA_PER_POST = 4;

/**
 * Detect the real image type from the file's magic bytes, so a client can't smuggle a non-image
 * (or a mismatched type) past us by lying in the multipart Content-Type header.
 */
export function sniffImageType(buf: Buffer): keyof typeof IMAGE_TYPES | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (buf.length >= 6 && buf.toString('ascii', 0, 4) === 'GIF8') return 'image/gif';
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

export interface MediaView {
  id: string;
  kind: string;
  mimeType: string;
  url: string;
  altText: string | null;
}

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private readonly root: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
  ) {
    this.root = resolve(process.cwd(), this.config.get('MEDIA_DIR'));
  }

  toView(m: PostMedia): MediaView {
    return {
      id: m.id,
      kind: m.kind,
      mimeType: m.mimeType,
      url: `/posts/media/${m.id}/raw`,
      altText: m.altText,
    };
  }

  /** Validate + persist an uploaded image, returning a pending (unattached) PostMedia. */
  async saveImage(
    userId: string,
    file: { mimeType: string; data: Buffer; altText?: string },
  ): Promise<PostMedia> {
    if (file.data.length === 0) throw new BadRequestException('Empty file.');
    if (file.data.length > MAX_IMAGE_BYTES) {
      throw new BadRequestException('Image is too large (max 976 KB for Bluesky).');
    }
    // Trust the bytes, not the client-declared Content-Type: sniff the real image type and use it
    // as the authoritative mime/extension. Rejects spoofed or non-image uploads.
    const sniffed = sniffImageType(file.data);
    if (!sniffed) {
      throw new BadRequestException('Unsupported or invalid image. Use JPEG, PNG, WebP or GIF.');
    }
    const ext = IMAGE_TYPES[sniffed];

    const dir = join(this.root, userId);
    if (!existsSync(dir)) await mkdir(dir, { recursive: true });
    const path = join(dir, `${randomUUID()}.${ext}`);
    await writeFile(path, file.data);

    return this.prisma.postMedia.create({
      data: {
        userId,
        kind: 'image',
        mimeType: sniffed,
        path,
        size: file.data.length,
        altText: file.altText ?? null,
      },
    });
  }

  /** Attach uploaded media to a post (owner-scoped), preserving the given order. */
  async attachToPost(userId: string, postId: string, mediaIds: string[]): Promise<void> {
    if (mediaIds.length === 0) return;
    const owned = await this.prisma.postMedia.findMany({
      where: { id: { in: mediaIds }, userId, postId: null },
    });
    if (owned.length !== mediaIds.length) {
      throw new BadRequestException('One or more media items were not found.');
    }
    await Promise.all(
      mediaIds.slice(0, MAX_MEDIA_PER_POST).map((id, order) =>
        this.prisma.postMedia.update({ where: { id }, data: { postId, order } }),
      ),
    );
  }

  /** Load a post's media from disk as publish-ready buffers (ordered). */
  async loadForPublish(postId: string): Promise<PublishMedia[]> {
    const rows = await this.prisma.postMedia.findMany({
      where: { postId },
      orderBy: { order: 'asc' },
    });
    const out: PublishMedia[] = [];
    for (const m of rows) {
      try {
        const data = await readFile(m.path);
        out.push({
          data,
          mimeType: m.mimeType,
          altText: m.altText ?? undefined,
          kind: m.kind as 'image' | 'video',
        });
      } catch (err) {
        this.logger.warn(`Missing media file for ${m.id}: ${(err as Error).message}`);
      }
    }
    return out;
  }

  async listForPost(postId: string): Promise<MediaView[]> {
    const rows = await this.prisma.postMedia.findMany({ where: { postId }, orderBy: { order: 'asc' } });
    return rows.map((m) => this.toView(m));
  }

  /** Read raw bytes by media id, scoped to the owner (prevents cross-user access / IDOR). */
  async readRaw(id: string, userId: string): Promise<{ mimeType: string; data: Buffer }> {
    const m = await this.prisma.postMedia.findFirst({ where: { id, userId } });
    if (!m) throw new NotFoundException('Media not found');
    const data = await readFile(m.path).catch(() => {
      throw new NotFoundException('Media file missing');
    });
    return { mimeType: m.mimeType, data };
  }
}
