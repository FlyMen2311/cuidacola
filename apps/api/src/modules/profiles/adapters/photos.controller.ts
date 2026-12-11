import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Put,
  Res,
  StreamableFile,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiProduces,
} from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import type { z } from 'zod';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { Photos } from '../application/photos.js';
import { PHOTO_TYPES } from '../domain/photo.js';
import { photoPath, photoResponse } from './profile.schemas.js';

const binary = { type: 'string', format: 'binary' } as const;

@Controller()
export class PhotosController {
  constructor(private readonly photos: Photos) {}

  // The body is the picture itself. PUT always needs a CORS preflight.
  @Put('me/photo')
  @UseGuards(SessionGuard)
  @ApiCookieAuth()
  @ApiConsumes(...PHOTO_TYPES)
  @ApiBody({ schema: binary })
  @ApiOkResponse({ standardSchema: photoResponse })
  async uploadPhoto(
    @CurrentUser() user: SessionUser,
    @Body() body: unknown,
  ): Promise<z.infer<typeof photoResponse>> {
    if (!Buffer.isBuffer(body)) throw new UnprocessableEntityException('NOT_AN_IMAGE');
    const result = await this.photos.replace(user.id, body);
    if (result === 'PROFILE_REQUIRED') throw new ConflictException(result);
    if (result === 'NOT_AN_IMAGE') throw new UnprocessableEntityException(result);
    return { photo: photoPath(result.key) };
  }

  @Delete('me/photo')
  @UseGuards(SessionGuard)
  @ApiCookieAuth()
  @HttpCode(204)
  @ApiNoContentResponse()
  async removePhoto(@CurrentUser() user: SessionUser): Promise<void> {
    await this.photos.remove(user.id);
  }

  @Get('photos/:key')
  @ApiProduces('image/webp')
  @ApiOkResponse({ schema: binary })
  async photo(
    @Param('key') key: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<StreamableFile> {
    const bytes = await this.photos.read(key);
    if (!bytes) throw new NotFoundException('PHOTO_NOT_FOUND');
    // Short enough that a removed photo stops being shown the same day.
    reply.header('cache-control', 'public, max-age=3600');
    reply.header('x-content-type-options', 'nosniff');
    return new StreamableFile(bytes, { type: 'image/webp' });
  }
}
