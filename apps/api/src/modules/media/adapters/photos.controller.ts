import { Controller, Get, NotFoundException, Param, Res, StreamableFile } from '@nestjs/common';
import { ApiOkResponse, ApiProduces } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import { PhotoLibrary } from '../application/photo-library.js';
import { binary } from './photo-path.js';

@Controller('photos')
export class PhotosController {
  constructor(private readonly library: PhotoLibrary) {}

  @Get(':key')
  @ApiProduces('image/webp')
  @ApiOkResponse({ schema: binary })
  async photo(
    @Param('key') key: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<StreamableFile> {
    const bytes = await this.library.read(key);
    if (!bytes) throw new NotFoundException('PHOTO_NOT_FOUND');
    // Short enough that a removed photo stops being shown the same day.
    reply.header('cache-control', 'public, max-age=3600');
    reply.header('x-content-type-options', 'nosniff');
    return new StreamableFile(bytes, { type: 'image/webp' });
  }
}
