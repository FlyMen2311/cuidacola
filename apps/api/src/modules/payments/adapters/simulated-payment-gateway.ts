import { Injectable } from '@nestjs/common';
import { PaymentGateway } from '../application/payment-gateway.port.js';

/** Stands in for Stripe until there are keys: it moves no money, and remembers nothing. */
@Injectable()
export class SimulatedPaymentGateway extends PaymentGateway {
  readonly simulated = true;

  async hold(bookingId: string) {
    return { reference: `sim_${bookingId}` };
  }

  async release() {}
  async refund() {}
}
