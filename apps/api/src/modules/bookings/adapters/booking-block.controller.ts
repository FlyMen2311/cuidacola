import { Controller, HttpCode, NotFoundException, Param, Put, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse } from '@nestjs/swagger';
import { Blocks } from '../../blocks/application/blocks.js';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { BookingRepository } from '../application/booking-repository.port.js';

/**
 * Blocking is done from a booking, which is how two people come to know each other, so nobody has
 * to be given the account id of the other (spec 011).
 */
@Controller('me/bookings')
@UseGuards(SessionGuard)
@ApiCookieAuth()
export class BookingBlockController {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly blocks: Blocks,
  ) {}

  @Put(':id/block')
  @HttpCode(204)
  @ApiNoContentResponse()
  async blockOther(@CurrentUser() user: SessionUser, @Param('id') id: string): Promise<void> {
    const booking = await this.bookings.find(user.id, id);
    if (!booking) throw new NotFoundException('NOT_FOUND');
    const other = booking.ownerId === user.id ? booking.sitterId : booking.ownerId;
    if ((await this.blocks.block(user.id, other)) === 'NOT_FOUND') {
      throw new NotFoundException('NOT_FOUND');
    }
  }
}
