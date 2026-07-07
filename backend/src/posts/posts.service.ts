import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Platform, Post, PostStatus, PostTarget } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AccountsService } from '../accounts/accounts.service';
import { ConnectorRegistry } from '../accounts/connectors/connector.registry';

export interface PostTargetView {
  id: string;
  platform: string;
  status: PostStatus;
  externalUrl: string | null;
  error: string | null;
  publishedAt: Date | null;
}
export interface PostView {
  id: string;
  text: string;
  status: PostStatus;
  scheduledAt: Date | null;
  createdAt: Date;
  targets: PostTargetView[];
}

interface CreateInput {
  text: string;
  connectionIds: string[];
  scheduledAt?: string;
  publishNow?: boolean;
}

@Injectable()
export class PostsService {
  private readonly logger = new Logger(PostsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly accounts: AccountsService,
    private readonly registry: ConnectorRegistry,
  ) {}

  private toView(post: Post & { targets: PostTarget[] }): PostView {
    return {
      id: post.id,
      text: post.text,
      status: post.status,
      scheduledAt: post.scheduledAt,
      createdAt: post.createdAt,
      targets: post.targets.map((t) => ({
        id: t.id,
        platform: t.platform,
        status: t.status,
        externalUrl: t.externalUrl,
        error: t.error,
        publishedAt: t.publishedAt,
      })),
    };
  }

  private async view(postId: string): Promise<PostView> {
    const post = await this.prisma.post.findUnique({ where: { id: postId }, include: { targets: true } });
    if (!post) throw new NotFoundException('Post not found');
    return this.toView(post);
  }

  /** Create a post (and its per-account targets). Publishes now unless scheduled for the future. */
  async create(userId: string, input: CreateInput): Promise<PostView> {
    const connections = await this.prisma.socialConnection.findMany({
      where: { id: { in: input.connectionIds }, userId },
    });
    if (connections.length !== input.connectionIds.length) {
      throw new BadRequestException('One or more connections were not found.');
    }

    const scheduledAt = input.scheduledAt ? new Date(input.scheduledAt) : null;
    const isScheduled = !!scheduledAt && scheduledAt.getTime() > Date.now();
    const initial: PostStatus = isScheduled ? 'scheduled' : 'draft';

    const post = await this.prisma.post.create({
      data: {
        userId,
        text: input.text,
        status: initial,
        scheduledAt,
        targets: {
          create: connections.map((c) => ({
            connectionId: c.id,
            platform: c.platform,
            status: initial,
          })),
        },
      },
      include: { targets: true },
    });

    if (!isScheduled && (input.publishNow ?? true)) {
      return this.publishPost(post.id);
    }
    return this.toView(post);
  }

  /** Publish a post to all of its targets, updating statuses per target and in aggregate. */
  async publishPost(postId: string): Promise<PostView> {
    const post = await this.prisma.post.findUnique({ where: { id: postId }, include: { targets: true } });
    if (!post) throw new NotFoundException('Post not found');

    await this.prisma.post.update({ where: { id: postId }, data: { status: 'publishing' } });

    for (const target of post.targets) {
      await this.prisma.postTarget.update({ where: { id: target.id }, data: { status: 'publishing' } });
      try {
        const ctx = await this.accounts.getPublishContext(post.userId, target.connectionId);
        const connector = this.registry.get(ctx.platform);
        const result = await connector.publish(ctx.tokens, { content: post.text });
        if (result.updatedTokens) {
          await this.accounts.persistRotatedTokens(target.connectionId, result.updatedTokens);
        }
        await this.prisma.postTarget.update({
          where: { id: target.id },
          data: {
            status: 'published',
            externalId: result.externalId,
            externalUrl: result.externalUrl ?? null,
            error: null,
            publishedAt: new Date(),
          },
        });
      } catch (err) {
        this.logger.warn(`Publish failed for target ${target.id}: ${(err as Error).message}`);
        await this.prisma.postTarget.update({
          where: { id: target.id },
          data: { status: 'failed', error: (err as Error).message.slice(0, 500) },
        });
      }
    }

    const targets = await this.prisma.postTarget.findMany({ where: { postId } });
    const anyPublished = targets.some((t) => t.status === 'published');
    const aggregate: PostStatus = anyPublished ? 'published' : 'failed';
    await this.prisma.post.update({ where: { id: postId }, data: { status: aggregate } });
    return this.view(postId);
  }

  /** Create a post targeting all of a user's connections on the given platforms (gRPC path). */
  async createForPlatforms(
    userId: string,
    input: { text: string; platforms: string[]; scheduledAt?: string },
  ): Promise<PostView> {
    const connections = await this.prisma.socialConnection.findMany({
      where: { userId, platform: { in: input.platforms as Platform[] } },
    });
    if (connections.length === 0) {
      throw new BadRequestException('No connected accounts for the requested platforms.');
    }
    return this.create(userId, {
      text: input.text,
      connectionIds: connections.map((c) => c.id),
      scheduledAt: input.scheduledAt,
    });
  }

  /** Ownership-checked manual publish. */
  async publishForUser(userId: string, postId: string): Promise<PostView> {
    const post = await this.prisma.post.findFirst({ where: { id: postId, userId } });
    if (!post) throw new NotFoundException('Post not found');
    return this.publishPost(postId);
  }

  /** Publish all scheduled posts whose time has arrived (called by the scheduler). */
  async publishDue(): Promise<number> {
    const due = await this.prisma.post.findMany({
      where: { status: 'scheduled', scheduledAt: { lte: new Date() } },
      select: { id: true },
    });
    for (const p of due) {
      await this.publishPost(p.id).catch((e) =>
        this.logger.error(`Scheduled publish failed for ${p.id}: ${(e as Error).message}`),
      );
    }
    return due.length;
  }

  async list(userId: string): Promise<PostView[]> {
    const posts = await this.prisma.post.findMany({
      where: { userId },
      include: { targets: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return posts.map((p) => this.toView(p));
  }

  async getStatus(postId: string): Promise<PostView> {
    return this.view(postId);
  }
}
