import type { Booking } from '../../bookings/domain/booking.js';
import type { Payment, PaymentStatus } from '../domain/payment.js';

export interface HeldPayment {
  payment: Payment;
  booking: Booking;
}

export abstract class PaymentRepository {
  abstract find(bookingId: string): Promise<Payment | null>;
  /** The primary key decides when two arrive together. A payment already held is written in the ledger. */
  abstract add(payment: Payment): Promise<'ADDED' | 'ALREADY_PAID'>;
  /**
   * A pending payment becomes held with the gateway's own reference, once, and the ledger says so: false when it
   * was not pending.
   */
  abstract confirm(bookingId: string, reference: string): Promise<boolean>;
  /**
   * A pending payment is dropped (the owner did not pay), so they can start again. With `late`, the owner did pay
   * but too late for dates that are no longer free: the charge is written in the ledger as held and given back, in
   * the same transaction, before the gateway gives it back.
   */
  abstract abandon(
    bookingId: string,
    checkout: string,
    late?: { reference: string; amountCents: number },
  ): Promise<boolean>;
  /**
   * A charge that was given back whole without the booking changing (the owner paid twice), written in the ledger
   * once it went back. Written already, it writes nothing.
   */
  abstract returned(bookingId: string, reference: string, amountCents: number): Promise<void>;
  /** A pending payment now waits on another checkout. */
  abstract retarget(bookingId: string, checkout: string): Promise<boolean>;
  /**
   * Moves a held payment on, once, and writes in the ledger where the money went: false when someone else already
   * did. `due` hands it over after the care; `cancellation` divides it as the policy of the day said.
   */
  abstract close(
    bookingId: string,
    status: Exclude<PaymentStatus, 'held' | 'pending'>,
    cause: 'due' | 'cancellation',
    settled?: { refundCents: number; feeCents: number; payoutCents: number },
  ): Promise<boolean>;
  /** Whether a dispute holds the money of this booking back. */
  abstract frozen(bookingId: string): Promise<boolean>;
  /** Payments still held, with their booking: the money under dispute is not among them. */
  abstract held(bookingId?: string): Promise<HeldPayment[]>;
}
