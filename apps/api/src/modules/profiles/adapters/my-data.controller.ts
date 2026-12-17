import {
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiOkResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import { shownMessage } from '../../bookings/adapters/booking.schemas.js';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { photoPath } from '../../media/adapters/photo-path.js';
import { shownPet } from '../../pets/adapters/pet.schemas.js';
import { MyData } from '../application/my-data.js';
import { exportResponse } from './profile.schemas.js';

@Controller('me')
@UseGuards(SessionGuard)
@ApiCookieAuth()
export class MyDataController {
  constructor(private readonly myData: MyData) {}

  @Get('export')
  @ApiOkResponse({ standardSchema: exportResponse })
  async exportData(@CurrentUser() user: SessionUser): Promise<z.input<typeof exportResponse>> {
    const data = await this.myData.export(user.id);
    if (!data) throw new NotFoundException();
    const { photoKey, gallery, pets, bookings, ...rest } = data;
    // Dates travel as text.
    return JSON.parse(
      JSON.stringify({
        ...rest,
        photo: photoKey && photoPath(photoKey),
        gallery: gallery.map(({ photoKey: key, ...one }) => ({ photo: photoPath(key), ...one })),
        pets: pets.map(shownPet),
        // Without the other person's account id.
        bookings: bookings.map(({ ownerId, sitterId, chat, ...one }) => ({
          ...one,
          chat: chat.map((message) => shownMessage(user.id, message)),
          role: ownerId === user.id ? 'owner' : 'sitter',
        })),
      }),
    );
  }

  @Delete()
  @HttpCode(204)
  @ApiNoContentResponse()
  async deleteAccount(@CurrentUser() user: SessionUser): Promise<void> {
    const result = await this.myData.delete(user);
    if (result === 'SIGN_IN_AGAIN') throw new ForbiddenException(result);
    if (result === 'MONEY_HELD' || result === 'OPEN_BOOKING') throw new ConflictException(result);
    if (result === 'TRY_LATER') throw new ServiceUnavailableException(result);
  }
}
