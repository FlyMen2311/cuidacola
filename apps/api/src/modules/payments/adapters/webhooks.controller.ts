import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  NotFoundException,
  Post,
  Req,
} from '@nestjs/common';
import { ApiNoContentResponse } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { PaymentGateway } from '../application/payment-gateway.port.js';
import { Payments } from '../application/payments.js';

/** Where the payment provider tells us what happened. Nobody signs in here: the signature is the proof. */
@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly gateway: PaymentGateway,
    private readonly payments: Payments,
  ) {}

  @Post('stripe')
  @HttpCode(204)
  @ApiNoContentResponse()
  async stripe(
    @Req() request: FastifyRequest,
    @Headers('stripe-signature') signature?: string,
  ): Promise<void> {
    if (this.gateway.simulated) throw new NotFoundException();
    if (!signature || !request.rawBody) throw new BadRequestException('BAD_SIGNATURE');
    let notice: ReturnType<PaymentGateway['notice']>;
    try {
      notice = this.gateway.notice(request.rawBody, signature);
    } catch {
      // Not from Stripe, or tampered with: say nothing about why.
      throw new BadRequestException('BAD_SIGNATURE');
    }
    if (notice) await this.payments.notified(notice);
  }
}
