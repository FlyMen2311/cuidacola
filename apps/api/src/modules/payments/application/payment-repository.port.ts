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
  /** A pending payment becomes held with the gateway's own reference, once: false when it was not pending. */
  abstract confirm(bookingId: string, reference: string): Promise<boolean>;
  /** A pending payment is dropped (the owner did not pay), so they can start again. */
  abstract abandon(bookingId: string, checkout: string): Promise<boolean>;
  /** A pending payment now waits on another checkout. */
  abstract retarget(bookingId: string, checkout: string): Promise<boolean>;
  /** Moves a held payment on, once: false when someone else already did. */
  abstract close(
    bookingId: string,
    status: Exclude<PaymentStatus, 'held' | 'pending'>,
    settled?: { refundCents: number; feeCents: number; payoutCents: number },
  ): Promise<boolean>;
  /** Whether a dispute holds the money of this booking back. */
  abstract frozen(bookingId: string): Promise<boolean>;
  /** Payments still held, with their booking: the money under dispute is not among them. */
  abstract held(bookingId?: string): Promise<HeldPayment[]>;
}
