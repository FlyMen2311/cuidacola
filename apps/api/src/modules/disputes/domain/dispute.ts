import type { Booking, Role } from '../../bookings/domain/booking.js';
import { addDays } from '../../bookings/domain/dates.js';
import { CLAIM_DAYS, type PaymentStatus } from '../../payments/domain/payment.js';

export const REASONS = [
  'no_show',
  'not_as_described',
  'animal_harm',
  'property_damage',
  'other',
] as const;
export type Reason = (typeof REASONS)[number];

export const MIN_TEXT = 10;
export const MAX_TEXT = 2000;
/** The other side has this long to give their version; after it, it is decided with what there is (FR-008). */
export const RESPONSE_HOURS = 48;

export type DisputeStatus = 'open' | 'resolved';

export interface Dispute {
  bookingId: string;
  openedBy: Role;
  reason: Reason;
  description: string;
  status: DisputeStatus;
  openedAt: Date;
  respondBy: Date;
  response: string | null;
  respondedAt: Date | null;
}

export type OpenRefusal = 'NOT_ALLOWED' | 'ALREADY_OPEN';

/**
 * A dispute can be opened over a paid booking once the care is over and until the money is handed
 * over (FR-006): the two days after the last day. Before that there is no care to complain about, and
 * after it the money has gone.
 */
export function openProblem(
  booking: Pick<Booking, 'status' | 'to'>,
  payment: PaymentStatus | 'unpaid',
  existing: Dispute | null,
  today: string,
): OpenRefusal | null {
  if (existing) return 'ALREADY_OPEN';
  const over = today > booking.to && today <= addDays(booking.to, CLAIM_DAYS);
  return booking.status === 'accepted' && payment === 'held' && over ? null : 'NOT_ALLOWED';
}

/** The side that did not open it, once, while the time lasts. */
export function mayRespond(dispute: Dispute, role: Role, now: Date): boolean {
  return (
    dispute.status === 'open' &&
    role !== dispute.openedBy &&
    dispute.response === null &&
    now.getTime() <= dispute.respondBy.getTime()
  );
}

export const respondBy = (openedAt: Date) =>
  new Date(openedAt.getTime() + RESPONSE_HOURS * 3_600_000);

/** What an administrator decides about the money held: all to the sitter, all back, or shared. */
export const OUTCOMES = ['release', 'refund', 'split'] as const;
export type Outcome = (typeof OUTCOMES)[number];
export const MIN_REASON = 20;
export const MAX_REASON = 2000;

export type DecisionProblem = 'REASON_TOO_SHORT' | 'BAD_AMOUNT';

/**
 * The share that goes back to the owner for a decision, or what is wrong with it. A split has to give
 * each side something: an amount of nothing or of everything is one of the other two outcomes.
 */
export function refundOf(
  outcome: Outcome,
  amountCents: number,
  requested: number | undefined,
  reason: string,
): number | DecisionProblem {
  if (reason.trim().length < MIN_REASON) return 'REASON_TOO_SHORT';
  if (outcome === 'release') return 0;
  if (outcome === 'refund') return amountCents;
  return requested !== undefined && requested > 0 && requested < amountCents
    ? requested
    : 'BAD_AMOUNT';
}

export interface Decision {
  bookingId: string;
  decidedBy: string;
  outcome: Outcome;
  refundCents: number;
  /** What was held, as it was when it was decided. */
  amountCents: number;
  reason: string;
  decidedAt: Date;
}
