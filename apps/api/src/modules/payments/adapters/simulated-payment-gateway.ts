import { Injectable } from '@nestjs/common';
import { type Collection, PaymentGateway } from '../application/payment-gateway.port.js';

/** Stands in for Stripe in development and tests: it moves no money, and remembers nothing. */
@Injectable()
export class SimulatedPaymentGateway extends PaymentGateway {
  readonly simulated = true;

  async collect({ bookingId }: Collection) {
    return { kind: 'paid' as const, reference: `sim_${bookingId}` };
  }

  async release() {}
  async refund() {}

  notice(): null {
    return null;
  }
}
