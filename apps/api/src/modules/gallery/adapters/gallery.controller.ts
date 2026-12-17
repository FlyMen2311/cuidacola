import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Put,
  StandardSchemaValidationPipe,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiCreatedResponse,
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
import { binary } from '../../media/adapters/photo-path.js';
import { PHOTO_TYPES } from '../../media/domain/photo.js';
import { Gallery } from '../application/gallery.js';
import { MAX_GALLERY_PHOTOS } from '../domain/gallery.js';
import {
  arrangeBody,
  galleryPhotoResponse,
  galleryResponse,
  shownPhoto,
} from './gallery.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

@Controller('me/gallery')
@UseGuards(SessionGuard)
@ApiCookieAuth()
export class GalleryController {
  constructor(private readonly gallery: Gallery) {}

  @Get()
  @ApiOkResponse({ standardSchema: galleryResponse })
  async myGallery(@CurrentUser() user: SessionUser): Promise<z.infer<typeof galleryResponse>> {
    const photos = await this.gallery.mine(user.id);
    return { photos: photos.map(shownPhoto), max: MAX_GALLERY_PHOTOS };
  }

  // The body is the picture itself, one per request: if one fails, the others stay.
  @RateLimited(40)
  @Post()
  @ApiConsumes(...PHOTO_TYPES)
  @ApiBody({ schema: binary })
  @ApiCreatedResponse({ standardSchema: galleryPhotoResponse })
  async addGalleryPhoto(
    @CurrentUser() user: SessionUser,
    @Body() body: unknown,
  ): Promise<z.infer<typeof galleryPhotoResponse>> {
    if (!Buffer.isBuffer(body)) throw new UnprocessableEntityException('NOT_AN_IMAGE');
    const result = await this.gallery.add(user.id, body);
    if (typeof result !== 'string') return shownPhoto(result);
    if (result === 'SITTER_MODE_OFF' || result === 'GALLERY_FULL') {
      throw new ConflictException(result);
    }
    throw new UnprocessableEntityException(result);
  }

  @Put()
  @HttpCode(204)
  @ApiNoContentResponse()
  async arrangeGallery(
    @CurrentUser() user: SessionUser,
    @Body({ schema: arrangeBody, pipes: [validate] }) body: z.output<typeof arrangeBody>,
  ): Promise<void> {
    const refused = await this.gallery.arrange(user.id, body);
    if (refused === 'GALLERY_CHANGED') throw new ConflictException(refused);
    if (refused) throw new UnprocessableEntityException(refused);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  async removeGalleryPhoto(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
  ): Promise<void> {
    if (!(await this.gallery.remove(user.id, id))) throw new NotFoundException('PHOTO_NOT_FOUND');
  }
}
