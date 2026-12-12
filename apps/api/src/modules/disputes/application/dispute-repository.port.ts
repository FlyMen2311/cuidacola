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
  /** Whether it is waiting for the review of a first decision. */
  review: boolean;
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
   * Writes the first decision: the dispute waits for the time of a review before anything is paid.
   * Refused when somebody decided it first or the money is no longer held.
   */
  abstract decide(decision: Decision): Promise<'DECIDED' | 'ALREADY_DECIDED' | 'NOT_HELD'>;
  /**
   * Writes the decision of the review and moves the money with it, all or nothing: it is final.
   * Refused when it is not waiting for a review any more or the money is no longer held.
   */
  abstract review(
    decision: Decision,
    money: Money,
  ): Promise<'DECIDED' | 'ALREADY_DECIDED' | 'NOT_HELD'>;
  /** Asks for a review, only while the first decision is not older than `since`. */
  abstract requestReview(bookingId: string, since: Date): Promise<boolean>;
  /** The first decisions whose time to be reviewed ended before `before` and still wait to be applied. */
  abstract due(before: Date): Promise<Decision[]>;
  /** Applies a first decision that nobody asked to review: moves the money and closes the dispute. */
  abstract finish(bookingId: string, money: Money, now: Date): Promise<boolean>;
}

export interface Money {
  status: Exclude<PaymentStatus, 'held'>;
  refundCents: number;
  feeCents: number;
  payoutCents: number;
}
