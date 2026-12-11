import {
  Body,
  ConflictException,
  Controller,
  Get,
  HttpStatus,
  NotFoundException,
  Param,
  Put,
  StandardSchemaValidationPipe,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { photoPath } from '../../profiles/adapters/profile.schemas.js';
import { Sitters } from '../application/sitters.js';
import {
  myOfferResponse,
  offerBody,
  offerResponse,
  publicSitterResponse,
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

  @Get('sitters/:id')
  @ApiOkResponse({ standardSchema: publicSitterResponse })
  async publicSitter(@Param('id') id: string): Promise<z.infer<typeof publicSitterResponse>> {
    const sitter = await this.sitters.publicSitter(id);
    if (!sitter) throw new NotFoundException('SITTER_NOT_FOUND');
    const { photoKey, ...shown } = sitter;
    return { ...shown, photo: photoKey && photoPath(photoKey) };
  }
}
