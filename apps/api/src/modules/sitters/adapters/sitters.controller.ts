import {
  Body,
  ConflictException,
  Controller,
  Get,
  HttpStatus,
  NotFoundException,
  Param,
  Put,
  Query,
  StandardSchemaValidationPipe,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiQuery } from '@nestjs/swagger';
import type { z } from 'zod';
import { shownPhoto } from '../../gallery/adapters/gallery.schemas.js';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { photoPath } from '../../media/adapters/photo-path.js';
import { smallKey } from '../../media/domain/photo.js';
import { Sitters } from '../application/sitters.js';
import { DOG_SIZES, PETS, SERVICES } from '../domain/sitter-offer.js';
import { RADII_KM, SITEMAP_LIMIT, SORTS, snap } from '../domain/sitter-search.js';
import {
  myOfferResponse,
  offerBody,
  offerResponse,
  publicSitterResponse,
  searchQuery,
  searchResponse,
  sitemapResponse,
} from './sitter.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

@Controller()
export class SittersController {
  constructor(private readonly sitters: Sitters) {}

  @Get('me/sitter-offer')
  @UseGuards(SessionGuard)
  @ApiCookieAuth()
  @ApiOkResponse({ standardSchema: myOfferResponse })
  async myOffer(@CurrentUser() user: SessionUser): Promise<z.infer<typeof myOfferResponse>> {
    return { offer: await this.sitters.myOffer(user.id) };
  }

  @Put('me/sitter-offer')
  @UseGuards(SessionGuard)
  @ApiCookieAuth()
  @ApiOkResponse({ standardSchema: offerResponse })
  async saveOffer(
    @CurrentUser() user: SessionUser,
    @Body({ schema: offerBody, pipes: [validate] }) body: z.output<typeof offerBody>,
  ): Promise<z.infer<typeof offerResponse>> {
    const result = await this.sitters.save(user.id, body);
    if (typeof result !== 'string') return result;
    if (result === 'SITTER_MODE_OFF') throw new ConflictException(result);
    throw new UnprocessableEntityException(result);
  }

  @Get('sitters')
  @ApiQuery({ name: 'postalCode', type: String, required: false })
  @ApiQuery({ name: 'radiusKm', enum: [...RADII_KM], required: false })
  @ApiQuery({ name: 'service', enum: [...SERVICES], required: false })
  @ApiQuery({ name: 'pet', enum: [...PETS], required: false })
  @ApiQuery({ name: 'lat', type: Number, required: false })
  @ApiQuery({ name: 'lng', type: Number, required: false })
  @ApiQuery({ name: 'dogSize', enum: [...DOG_SIZES], required: false })
  @ApiQuery({ name: 'maxPriceCents', type: Number, required: false })
  @ApiQuery({ name: 'sort', enum: [...SORTS], required: false })
  @ApiQuery({ name: 'page', type: Number, required: false })
  @ApiOkResponse({ standardSchema: searchResponse })
  async searchSitters(
    @Query({ schema: searchQuery, pipes: [validate] }) query: z.output<typeof searchQuery>,
  ): Promise<z.infer<typeof searchResponse>> {
    const { postalCode, lat, lng, ...rest } = query;
    const origin = postalCode !== undefined ? { postalCode } : snap(lat as number, lng as number);
    const result = await this.sitters.search({ ...rest, origin });
    if (typeof result === 'string') throw new UnprocessableEntityException(result);
    return {
      hasMore: result.hasMore,
      sitters: result.sitters.map(({ photoKey, home, ...shown }) => ({
        ...shown,
        photo: photoPath(photoKey),
        home: home && {
          photo: photoPath(smallKey(home.photoKey)),
          width: home.width,
          height: home.height,
        },
      })),
    };
  }

  /** What the web's sitemap lists: the ids of the public pages. The limit is the sitemap's own. */
  @Get('sitemap')
  @ApiOkResponse({ standardSchema: sitemapResponse })
  async sitemap(): Promise<z.infer<typeof sitemapResponse>> {
    const found = await this.sitters.listPublic(SITEMAP_LIMIT);
    return {
      sitters: found.map((one) => ({ id: one.id, updatedAt: one.updatedAt.toISOString() })),
    };
  }

  @Get('sitters/:id')
  @ApiOkResponse({ standardSchema: publicSitterResponse })
  async publicSitter(@Param('id') id: string): Promise<z.infer<typeof publicSitterResponse>> {
    const sitter = await this.sitters.publicSitter(id);
    if (!sitter) throw new NotFoundException('SITTER_NOT_FOUND');
    const { photoKey, gallery, ...shown } = sitter;
    return {
      ...shown,
      photo: photoKey && photoPath(photoKey),
      gallery: gallery.map(shownPhoto),
    };
  }
}
