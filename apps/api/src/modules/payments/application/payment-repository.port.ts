import type { Booking } from '../../bookings/domain/booking.js';
import type { Payment, PaymentStatus } from '../domain/payment.js';

export interface HeldPayment {
  payment: Payment;
  booking: Booking;
}

export abstract class PaymentRepository {
  abstract find(bookingId: string): Promise<Payment | null>;
  /** The primary key decides when two arrive together. */
  abstract add(payment: Payment): Promise<'ADDED' | 'ALREADY_PAID'>;
  /** Moves a held payment on, once: false when someone else already did. */
  abstract close(
    bookingId: string,
    status: Exclude<PaymentStatus, 'held'>,
    settled?: { refundCents: number; feeCents: number; payoutCents: number },
  ): Promise<boolean>;
  /** Whether a dispute holds the money of this booking back. */
  abstract frozen(bookingId: string): Promise<boolean>;
  /** Payments still held, with their booking: the money under dispute is not among them. */
  abstract held(bookingId?: string): Promise<HeldPayment[]>;
}
