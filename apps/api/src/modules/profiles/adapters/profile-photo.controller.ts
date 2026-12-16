import {
  Body,
  ConflictException,
  Controller,
  Delete,
  HttpCode,
  Put,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
} from '@nestjs/swagger';
import type { z } from 'zod';
import { RateLimited } from '../../../rate-limit/rate-limit.guard.js';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { binary, photoPath, photoResponse } from '../../media/adapters/photo-path.js';
import { PHOTO_TYPES } from '../../media/domain/photo.js';
import { Photos } from '../application/photos.js';

@Controller()
export class ProfilePhotoController {
  constructor(private readonly photos: Photos) {}

  // The body is the picture itself. PUT always needs a CORS preflight.
  @RateLimited(20)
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
    if (typeof result === 'string') throw new UnprocessableEntityException(result);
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
}
