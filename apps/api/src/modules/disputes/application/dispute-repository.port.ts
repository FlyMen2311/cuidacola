import type { Role } from '../../bookings/domain/booking.js';
import type { PaymentStatus } from '../../payments/domain/payment.js';
import type { Decision, Dispute, Reason } from '../domain/dispute.js';

/** One open dispute in the queue of whoever decides them. */
export interface QueuedDispute {
  bookingId: string;
  reason: Reason;
  openedBy: Role;
  openedAt: Date;
  respondBy: Date;
  amountCents: number;
  ownerName: string;
  sitterName: string;
}

/** Everything a person needs in front of them to decide a dispute fairly. */
export interface DisputeFile {
  dispute: Dispute;
  decisions: Decision[];
  booking: {
    service: string;
    from: string;
    to: string;
    status: string;
    totalCents: number;
    ownerName: string;
    sitterName: string;
  };
  payment: { status: string; amountCents: number; refundCents: number; payoutCents: number } | null;
  chat: { from: Role; body: string; sentAt: Date }[];
  reports: { from: Role; reason: string; details: string | null }[];
}

export abstract class DisputeRepository {
  /** The open disputes, the one that has waited longest first. */
  abstract queue(): Promise<QueuedDispute[]>;
  abstract file(bookingId: string): Promise<DisputeFile | null>;
  abstract find(bookingId: string): Promise<Dispute | null>;
  /**
   * Opens it only if the money of the booking is still held, in the same statement, so that the
   * moment it is handed over and the moment it is disputed cannot both win. Refuses a second one.
   */
  abstract open(dispute: Dispute): Promise<'OPENED' | 'ALREADY_OPEN' | 'NOT_HELD'>;
  /** Writes the other side's version once, while the time lasts: false when it no longer may be. */
  abstract respond(bookingId: string, text: string, now: Date): Promise<boolean>;
  /** What has been decided about it, oldest first. */
  abstract decisions(bookingId: string): Promise<Decision[]>;
  /**
   * Decides it: closes the dispute, writes the record and moves the held money, all or nothing. Refused
   * when somebody decided it first or the money is no longer held.
   */
  abstract resolve(
    decision: Decision,
    money: { status: Exclude<PaymentStatus, 'held'>; feeCents: number; payoutCents: number },
  ): Promise<'DECIDED' | 'ALREADY_DECIDED' | 'NOT_HELD'>;
}
