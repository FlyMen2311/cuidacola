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
import { ApiCookieAuth, ApiOkResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import { env } from '../../../config/env.js';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { Payments } from '../application/payments.js';
import { cancellationResponse, paymentResponse, payResponse } from './payment.schemas.js';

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

  /** Starts paying: the owner goes to `url` (the payment page) unless it was paid right away. */
  @Post('payment')
  @HttpCode(200)
  @ApiOkResponse({ standardSchema: payResponse })
  async payBooking(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
  ): Promise<z.infer<typeof payResponse>> {
    const back = new URL(`/bookings/${encodeURIComponent(id)}`, env().WEB_ORIGINS[0]).toString();
    const result = await this.payments.pay(user.id, id, back);
    if (result === 'NOT_FOUND') throw new NotFoundException(result);
    if (typeof result === 'string') throw new ConflictException(result);
    return result;
  }
}
