import { Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import Stripe from 'stripe';
import { env } from '../../config/env.js';
import { BookingRepository } from '../bookings/application/booking-repository.port.js';
import { BookingsModule } from '../bookings/bookings.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { PayoutReadiness } from '../payouts/application/payout-readiness.port.js';
import { Payouts } from '../payouts/application/payouts.js';
import { PayoutsModule } from '../payouts/payouts.module.js';
import { DrizzlePaymentRepository } from './adapters/drizzle-payment-repository.js';
import { PaymentsController } from './adapters/payments.controller.js';
import { SimulatedPaymentGateway } from './adapters/simulated-payment-gateway.js';
import { STRIPE } from './adapters/stripe-client.js';
import { StripePaymentGateway } from './adapters/stripe-payment-gateway.js';
import { WebhooksController } from './adapters/webhooks.controller.js';
import { PaymentGateway } from './application/payment-gateway.port.js';
import { PaymentRepository } from './application/payment-repository.port.js';
import { Payments } from './application/payments.js';

const EVERY_MS = 5 * 60_000;

@Module({
  imports: [IdentityModule, BookingsModule, PayoutsModule],
  controllers: [PaymentsController, WebhooksController],
  exports: [PaymentRepository, PaymentGateway],
  providers: [
    { provide: PaymentRepository, useClass: DrizzlePaymentRepository },
    // With a Stripe key (sandbox only, until spec 012) payments are real; without one they are simulated.
    {
      provide: STRIPE,
      useFactory: () => {
        const key = env().STRIPE_SECRET_KEY;
        return key ? new Stripe(key, { maxNetworkRetries: 2 }) : null;
      },
    },
    {
      provide: PaymentGateway,
      useFactory: (stripe: Stripe | null, payouts: Payouts) =>
        stripe ? new StripePaymentGateway(stripe, payouts) : new SimulatedPaymentGateway(),
      inject: [STRIPE, Payouts],
    },
    {
      provide: Payments,
      useFactory: (
        bookings: BookingRepository,
        repository: PaymentRepository,
        gateway: PaymentGateway,
        payouts: PayoutReadiness,
      ) => new Payments(bookings, repository, gateway, payouts),
      inject: [BookingRepository, PaymentRepository, PaymentGateway, PayoutReadiness],
    },
  ],
})
export class PaymentsModule implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;

  constructor(private readonly payments: Payments) {}

  onModuleInit() {
    // Hands over and returns what is due even when nobody opens the booking.
    this.timer = setInterval(() => {
      this.payments.settle().catch((error) => console.error('payments settle failed', error));
    }, EVERY_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }
}
