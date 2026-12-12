import { Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { BookingRepository } from '../bookings/application/booking-repository.port.js';
import { BookingsModule } from '../bookings/bookings.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { DrizzlePaymentRepository } from './adapters/drizzle-payment-repository.js';
import { PaymentsController } from './adapters/payments.controller.js';
import { SimulatedPaymentGateway } from './adapters/simulated-payment-gateway.js';
import { PaymentGateway } from './application/payment-gateway.port.js';
import { PaymentRepository } from './application/payment-repository.port.js';
import { Payments } from './application/payments.js';

const EVERY_MS = 5 * 60_000;

@Module({
  imports: [IdentityModule, BookingsModule],
  controllers: [PaymentsController],
  exports: [PaymentRepository, PaymentGateway],
  providers: [
    { provide: PaymentRepository, useClass: DrizzlePaymentRepository },
    { provide: PaymentGateway, useClass: SimulatedPaymentGateway },
    {
      provide: Payments,
      useFactory: (
        bookings: BookingRepository,
        repository: PaymentRepository,
        gateway: PaymentGateway,
      ) => new Payments(bookings, repository, gateway),
      inject: [BookingRepository, PaymentRepository, PaymentGateway],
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
