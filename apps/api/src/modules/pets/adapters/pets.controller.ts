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
import { binary, photoPath, photoResponse } from '../../media/adapters/photo-path.js';
import { PHOTO_TYPES } from '../../media/domain/photo.js';
import { type PetRefusal, Pets } from '../application/pets.js';
import { petBody, petListResponse, petResponse, shownPet } from './pet.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

function refuse(reason: PetRefusal): never {
  if (reason === 'NOT_FOUND') throw new NotFoundException('PET_NOT_FOUND');
  if (reason === 'TOO_MANY_PETS') throw new ConflictException(reason);
  throw new UnprocessableEntityException(reason);
}

@Controller('me/pets')
@UseGuards(SessionGuard)
@ApiCookieAuth()
export class PetsController {
  constructor(private readonly pets: Pets) {}

  @Get()
  @ApiOkResponse({ standardSchema: petListResponse })
  async listPets(@CurrentUser() user: SessionUser): Promise<z.infer<typeof petListResponse>> {
    return { pets: (await this.pets.list(user.id)).map(shownPet) };
  }

  // A JSON body needs a CORS preflight; anything else fails validation.
  @Post()
  @ApiCreatedResponse({ standardSchema: petResponse })
  async addPet(
    @CurrentUser() user: SessionUser,
    @Body({ schema: petBody, pipes: [validate] }) body: z.output<typeof petBody>,
  ): Promise<z.infer<typeof petResponse>> {
    const result = await this.pets.add(user.id, body);
    return typeof result === 'string' ? refuse(result) : shownPet(result);
  }

  @Put(':id')
  @ApiOkResponse({ standardSchema: petResponse })
  async updatePet(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: petBody, pipes: [validate] }) body: z.output<typeof petBody>,
  ): Promise<z.infer<typeof petResponse>> {
    const result = await this.pets.update(user.id, id, body);
    return typeof result === 'string' ? refuse(result) : shownPet(result);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  async removePet(@CurrentUser() user: SessionUser, @Param('id') id: string): Promise<void> {
    if (!(await this.pets.remove(user.id, id))) refuse('NOT_FOUND');
  }

  @RateLimited(20)
  @Put(':id/photo')
  @ApiConsumes(...PHOTO_TYPES)
  @ApiBody({ schema: binary })
  @ApiOkResponse({ standardSchema: photoResponse })
  async uploadPetPhoto(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<z.infer<typeof photoResponse>> {
    if (!Buffer.isBuffer(body)) refuse('NOT_AN_IMAGE');
    const result = await this.pets.setPhoto(user.id, id, body);
    return typeof result === 'string' ? refuse(result) : { photo: photoPath(result.key) };
  }

  @Delete(':id/photo')
  @HttpCode(204)
  @ApiNoContentResponse()
  async removePetPhoto(@CurrentUser() user: SessionUser, @Param('id') id: string): Promise<void> {
    if (!(await this.pets.removePhoto(user.id, id))) refuse('NOT_FOUND');
  }
}
