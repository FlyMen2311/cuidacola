import { Logger, Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import Stripe from 'stripe';
import { env } from '../../config/env.js';
import { BookingNotifier } from '../bookings/application/booking-notifier.port.js';
import { BookingRepository } from '../bookings/application/booking-repository.port.js';
import { BookingsModule } from '../bookings/bookings.module.js';
import { today } from '../bookings/domain/dates.js';
import { IdentityModule } from '../identity/identity.module.js';
import { PayoutReadiness } from '../payouts/application/payout-readiness.port.js';
import { Payouts } from '../payouts/application/payouts.js';
import { PayoutsModule } from '../payouts/payouts.module.js';
import { DrizzleLedgerBalances } from './adapters/drizzle-ledger-balances.js';
import { DrizzlePaymentRepository } from './adapters/drizzle-payment-repository.js';
import { PaymentsController } from './adapters/payments.controller.js';
import { SimulatedPaymentGateway } from './adapters/simulated-payment-gateway.js';
import { STRIPE } from './adapters/stripe-client.js';
import { StripePaymentGateway } from './adapters/stripe-payment-gateway.js';
import { WebhooksController } from './adapters/webhooks.controller.js';
import { LedgerBalances } from './application/ledger-balances.port.js';
import { LedgerCheck, shouldCheckAt } from './application/ledger-check.js';
import { PaymentGateway } from './application/payment-gateway.port.js';
import { PaymentRepository } from './application/payment-repository.port.js';
import { Payments } from './application/payments.js';

const EVERY_MS = 5 * 60_000;
/** How often it looks whether it is time for the daily check of the ledger. */
const CHECK_EVERY_MS = 15 * 60_000;

@Module({
  imports: [IdentityModule, BookingsModule, PayoutsModule],
  controllers: [PaymentsController, WebhooksController],
  exports: [PaymentRepository, PaymentGateway],
  providers: [
    { provide: PaymentRepository, useClass: DrizzlePaymentRepository },
    { provide: LedgerBalances, useClass: DrizzleLedgerBalances },
    {
      provide: LedgerCheck,
      useFactory: (balances: LedgerBalances) => {
        const logger = new Logger('LedgerCheck');
        return new LedgerCheck(balances, {
          info: (message) => logger.log(message),
          error: (message) => logger.error(message),
        });
      },
      inject: [LedgerBalances],
    },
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
        notifier: BookingNotifier,
      ) => new Payments(bookings, repository, gateway, payouts, notifier),
      inject: [
        BookingRepository,
        PaymentRepository,
        PaymentGateway,
        PayoutReadiness,
        BookingNotifier,
      ],
    },
  ],
})
export class PaymentsModule implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;
  private checker?: NodeJS.Timeout;
  private lastCheck: string | null = null;

  constructor(
    private readonly payments: Payments,
    private readonly ledger: LedgerCheck,
  ) {}

  onModuleInit() {
    // Hands over and returns what is due even when nobody opens the booking.
    this.timer = setInterval(() => {
      this.payments.settle().catch((error) => console.error('payments settle failed', error));
    }, EVERY_MS);
    this.timer.unref();
    // Once a day, at five in Madrid, the ledger is checked against the payments (spec 022). It only reads, so two
    // copies of the API may both check.
    this.checker = setInterval(() => {
      const now = new Date();
      if (!shouldCheckAt(now, this.lastCheck)) return;
      this.lastCheck = today(now);
      this.ledger.run().catch((error) => console.error('ledger check failed', error));
    }, CHECK_EVERY_MS);
    this.checker.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
    clearInterval(this.checker);
  }
}
