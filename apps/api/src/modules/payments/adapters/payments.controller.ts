import {
  ConflictException,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiOkResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { Payments } from '../application/payments.js';
import { cancellationResponse, paymentResponse } from './payment.schemas.js';

@Controller('me/bookings/:id')
@UseGuards(SessionGuard)
@ApiCookieAuth()
export class PaymentsController {
  constructor(private readonly payments: Payments) {}

  @Get('payment')
  @ApiOkResponse({ standardSchema: paymentResponse })
  async bookingPayment(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
  ): Promise<z.infer<typeof paymentResponse>> {
    const found = await this.payments.state(user.id, id);
    if (!found) throw new NotFoundException('NOT_FOUND');
    return found;
  }

  @Get('cancellation')
  @ApiOkResponse({ standardSchema: cancellationResponse })
  async bookingCancellation(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
  ): Promise<z.infer<typeof cancellationResponse>> {
    const found = await this.payments.cancellation(user.id, id);
    if (!found) throw new NotFoundException('NOT_FOUND');
    return found;
  }

  @Post('payment')
  @HttpCode(204)
  @ApiNoContentResponse()
  async payBooking(@CurrentUser() user: SessionUser, @Param('id') id: string): Promise<void> {
    const refusal = await this.payments.pay(user.id, id);
    if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
    if (refusal) throw new ConflictException(refusal);
  }
}
