import type { BookingRepository } from '../../bookings/application/booking-repository.port.js';
import { today } from '../../bookings/domain/dates.js';
import {
  due,
  type Payment,
  type PaymentStatus,
  payable,
  returnable,
  split,
} from '../domain/payment.js';
import type { PaymentGateway } from './payment-gateway.port.js';
import type { PaymentRepository } from './payment-repository.port.js';

export type PaymentRefusal = 'NOT_FOUND' | 'NOT_PAYABLE' | 'ALREADY_PAID';

export class Payments {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly repository: PaymentRepository,
    private readonly gateway: PaymentGateway,
  ) {}

  /** Where the money of a booking stands, for either side. */
  async state(userId: string, bookingId: string) {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return null;
    await this.settle(bookingId);
    const payment = await this.repository.find(bookingId);
    const amount = payment?.amountCents ?? booking.totalCents;
    return {
      simulated: this.gateway.simulated,
      status: (payment?.status ?? 'unpaid') as PaymentStatus | 'unpaid',
      amountCents: amount,
      // The sitter sees what they will get; the owner, what they pay.
      payoutCents: payment?.payoutCents ?? split(amount).payoutCents,
      feeCents: payment?.feeCents ?? split(amount).feeCents,
      canPay: !payment && userId === booking.ownerId && payable(booking, today()),
    };
  }

  async pay(userId: string, bookingId: string): Promise<PaymentRefusal | null> {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking || booking.ownerId !== userId) return 'NOT_FOUND';
    if (!payable(booking, today()))
      return (await this.repository.find(bookingId)) ? 'ALREADY_PAID' : 'NOT_PAYABLE';
    if (await this.repository.find(bookingId)) return 'ALREADY_PAID';
    const { reference } = await this.gateway.hold(bookingId, booking.totalCents);
    const payment: Payment = {
      bookingId,
      status: 'held',
      amountCents: booking.totalCents,
      ...split(booking.totalCents),
      reference,
    };
    return (await this.repository.add(payment)) === 'ADDED' ? null : 'ALREADY_PAID';
  }

  /** Hands over or returns what is due, once each, for one booking or all. */
  async settle(bookingId?: string): Promise<number> {
    let done = 0;
    for (const { payment, booking } of await this.repository.held(bookingId)) {
      const target = returnable(booking) ? 'refunded' : due(booking, today()) ? 'released' : null;
      if (!target) continue;
      // The gateway is safe to repeat; the database decides who closes it.
      if (target === 'refunded') await this.gateway.refund(payment.reference);
      else await this.gateway.release(payment.reference, payment.payoutCents);
      if (await this.repository.close(payment.bookingId, target)) done++;
    }
    return done;
  }
}
