import { Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { BookingRepository } from '../bookings/application/booking-repository.port.js';
import { BookingsModule } from '../bookings/bookings.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { PaymentGateway } from '../payments/application/payment-gateway.port.js';
import { PaymentRepository } from '../payments/application/payment-repository.port.js';
import { PaymentsModule } from '../payments/payments.module.js';
import { DisputesController } from './adapters/disputes.controller.js';
import { DrizzleDisputeRepository } from './adapters/drizzle-dispute-repository.js';
import { MailDisputeNotifier } from './adapters/mail-dispute-notifier.js';
import { DisputeNotifier } from './application/dispute-notifier.port.js';
import { DisputeRepository } from './application/dispute-repository.port.js';
import { Disputes } from './application/disputes.js';

const EVERY_MS = 5 * 60_000;

@Module({
  imports: [IdentityModule, BookingsModule, PaymentsModule],
  controllers: [DisputesController],
  exports: [Disputes],
  providers: [
    { provide: DisputeRepository, useClass: DrizzleDisputeRepository },
    { provide: DisputeNotifier, useClass: MailDisputeNotifier },
    {
      provide: Disputes,
      useFactory: (
        bookings: BookingRepository,
        payments: PaymentRepository,
        repository: DisputeRepository,
        notifier: DisputeNotifier,
        gateway: PaymentGateway,
      ) => new Disputes(bookings, payments, repository, notifier, gateway),
      inject: [
        BookingRepository,
        PaymentRepository,
        DisputeRepository,
        DisputeNotifier,
        PaymentGateway,
      ],
    },
  ],
})
export class DisputesModule implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;

  constructor(private readonly disputes: Disputes) {}

  onModuleInit() {
    // Applies the decisions that nobody asked to review, even when nobody opens the booking.
    this.timer = setInterval(() => {
      this.disputes.settle().catch((error) => console.error('disputes settle failed', error));
    }, EVERY_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }
}
