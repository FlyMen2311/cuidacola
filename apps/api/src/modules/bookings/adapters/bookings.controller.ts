import {
  Body,
  ConflictException,
  Controller,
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
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
} from '@nestjs/swagger';
import { z } from 'zod';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { photoPath } from '../../media/adapters/photo-path.js';
import { type BookingRefusal, Bookings } from '../application/bookings.js';
import {
  bookingBody,
  bookingListResponse,
  bookingResponse,
  shownBooking,
  statusBody,
  substitutesResponse,
} from './booking.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

const created = z.object({ id: z.string() });

const conflicts: BookingRefusal[] = [
  'PROFILE_REQUIRED',
  'DUPLICATE_REQUEST',
  'TOO_MANY_PENDING',
  'NOT_ALLOWED',
  'NO_ROOM',
  'REFUND_CHANGED',
  'PAYOUTS_REQUIRED',
];

function refuse(reason: BookingRefusal): never {
  if (reason === 'NOT_FOUND' || reason === 'SITTER_NOT_FOUND') throw new NotFoundException(reason);
  if (conflicts.includes(reason)) throw new ConflictException(reason);
  throw new UnprocessableEntityException(reason);
}

@Controller('me/bookings')
@UseGuards(SessionGuard)
@ApiCookieAuth()
export class BookingsController {
  constructor(private readonly bookings: Bookings) {}

  @Get()
  @ApiOkResponse({ standardSchema: bookingListResponse })
  async listBookings(
    @CurrentUser() user: SessionUser,
  ): Promise<z.infer<typeof bookingListResponse>> {
    return { bookings: (await this.bookings.list(user.id)).map(shownBooking) };
  }

  @Get(':id')
  @ApiOkResponse({ standardSchema: bookingResponse })
  async booking(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
  ): Promise<z.infer<typeof bookingResponse>> {
    const found = await this.bookings.find(user.id, id);
    return found ? shownBooking(found) : refuse('NOT_FOUND');
  }

  @Get(':id/substitutes')
  @ApiOkResponse({ standardSchema: substitutesResponse })
  async substitutes(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
  ): Promise<z.infer<typeof substitutesResponse>> {
    const result = await this.bookings.substitutes(user.id, id);
    if (result === 'NOT_FOUND') return refuse('NOT_FOUND');
    if (result === 'NOT_CANCELLED_BY_SITTER') throw new ConflictException(result);
    return {
      stay: result.stay,
      substitutes: result.substitutes.map(({ lastName, photoKey, ...one }) => ({
        ...one,
        lastInitial: lastName.slice(0, 1),
        photo: photoPath(photoKey),
      })),
    };
  }
  @Post()
  @ApiCreatedResponse({ standardSchema: created })
  async requestBooking(
    @CurrentUser() user: SessionUser,
    @Body({ schema: bookingBody, pipes: [validate] }) body: z.output<typeof bookingBody>,
  ): Promise<z.infer<typeof created>> {
    const result = await this.bookings.request(user.id, body);
    return typeof result === 'string' ? refuse(result) : result;
  }

  @Put(':id/status')
  @HttpCode(204)
  @ApiNoContentResponse()
  async answerBooking(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: statusBody, pipes: [validate] }) body: z.output<typeof statusBody>,
  ): Promise<void> {
    const refusal = await this.bookings.setStatus(
      user.id,
      id,
      body.status,
      body.expectedRefundCents,
    );
    if (refusal) refuse(refusal);
  }
}
