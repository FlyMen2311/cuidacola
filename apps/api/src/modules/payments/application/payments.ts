import type { BookingRepository } from '../../bookings/application/booking-repository.port.js';
import { choices, type Role } from '../../bookings/domain/booking.js';
import { refundFor } from '../../bookings/domain/cancellation.js';
import { today } from '../../bookings/domain/dates.js';
import {
  cancelledSplit,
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
      refundCents: payment?.refundCents ?? 0,
      frozen: payment ? await this.repository.frozen(bookingId) : false,
      // The sitter sees what they will get; the owner, what they pay.
      payoutCents: payment?.payoutCents ?? split(amount).payoutCents,
      feeCents: payment?.feeCents ?? split(amount).feeCents,
      canPay: !payment && userId === booking.ownerId && payable(booking, today()),
    };
  }

  /**
   * What cancelling would do to the money, for the screen that asks "are you sure". It uses the same
   * rule as the cancellation, so what is shown is what is given back unless a new day starts in between;
   * the cancellation itself is then refused until the person confirms the new figure.
   */
  async cancellation(userId: string, bookingId: string) {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return null;
    await this.settle(bookingId);
    const payment = await this.repository.find(bookingId);
    const role: Role = booking.ownerId === userId ? 'owner' : 'sitter';
    const paid = payment?.status === 'held';
    const policy = refundFor(
      { from: booking.from, totalCents: payment?.amountCents ?? booking.totalCents },
      role,
      today(),
    );
    return {
      canCancel: choices(booking, role, today()).includes('cancelled'),
      paid,
      // Without money held there is nothing to give back: cancelling costs nothing.
      refundCents: paid ? policy.refundCents : 0,
      keptCents: paid ? policy.keptCents : 0,
      percent: policy.percent,
      holdsUntil: paid ? policy.holdsUntil : null,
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
      refundCents: 0,
      ...split(booking.totalCents),
      reference,
    };
    return (await this.repository.add(payment)) === 'ADDED' ? null : 'ALREADY_PAID';
  }

  /** Hands over or returns what is due, once each, for one booking or all. */
  async settle(bookingId?: string): Promise<number> {
    let done = 0;
    for (const { payment, booking } of await this.repository.held(bookingId)) {
      // The gateway is safe to repeat; the database decides who closes it.
      if (returnable(booking)) {
        const { status, ...divided } = cancelledSplit(booking, payment.amountCents);
        if (divided.refundCents > 0)
          await this.gateway.refund(payment.reference, divided.refundCents);
        if (divided.payoutCents > 0)
          await this.gateway.release(payment.reference, divided.payoutCents);
        if (await this.repository.close(payment.bookingId, status, divided)) done++;
      } else if (due(booking, today())) {
        await this.gateway.release(payment.reference, payment.payoutCents);
        if (await this.repository.close(payment.bookingId, 'released')) done++;
      }
    }
    return done;
  }
}
