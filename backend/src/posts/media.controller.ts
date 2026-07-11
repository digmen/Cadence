import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { MediaService } from './media.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/strategies/jwt.strategy';

/** Fastify request augmented by @fastify/multipart. */
type MultipartRequest = FastifyRequest & {
  isMultipart(): boolean;
  file(): Promise<
    | { toBuffer(): Promise<Buffer>; mimetype: string; fields?: Record<string, unknown> }
    | undefined
  >;
};

@Controller('posts/media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  /** Upload a single image (multipart, field name `file`). Owner-scoped. */
  @Post()
  @UseGuards(JwtAuthGuard)
  async upload(@CurrentUser() user: AuthUser, @Req() req: MultipartRequest) {
    if (!req.isMultipart || !req.isMultipart()) {
      throw new BadRequestException('Expected a multipart upload.');
    }
    const part = await req.file();
    if (!part) throw new BadRequestException('No file provided.');
    const data = await part.toBuffer();
    const altRaw = (part.fields?.alt as { value?: string } | undefined)?.value;
    const saved = await this.media.saveImage(user.userId, {
      mimeType: part.mimetype,
      data,
      altText: typeof altRaw === 'string' ? altRaw : undefined,
    });
    return this.media.toView(saved);
  }

  /**
   * Stream raw media bytes by id — owner-scoped. The frontend loads these same-origin (via the
   * Next proxy), so auth cookies are sent and we can enforce ownership instead of relying on an
   * unguessable id.
   */
  @Get(':id/raw')
  @UseGuards(JwtAuthGuard)
  async raw(@CurrentUser() user: AuthUser, @Param('id') id: string, @Res() reply: FastifyReply) {
    const { mimeType, data } = await this.media.readRaw(id, user.userId);
    reply.header('cache-control', 'private, max-age=3600').type(mimeType).send(data);
  }
}
