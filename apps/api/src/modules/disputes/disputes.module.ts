import { Module } from '@nestjs/common';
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
export class DisputesModule {}
