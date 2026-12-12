import type { Role } from './booking.js';
import { addDays, daysBetween } from './dates.js';

/**
 * What the owner gets back when they cancel, by how many whole days are left until the first day
 * (spec 010, FR-001). The steps are product decisions: changing one changes what people were promised.
 * Ordered from the most days to the fewest; the last one has no lower limit.
 */
export const OWNER_REFUND_STEPS: readonly { minDaysBefore: number; percent: number }[] = [
  { minDaysBefore: 7, percent: 100 },
  { minDaysBefore: 2, percent: 50 },
  { minDaysBefore: Number.NEGATIVE_INFINITY, percent: 0 },
];

/**
 * A sitter who cancels three accepted bookings within 90 days goes behind the rest in the "best" and
 * "rating" orders until they have fewer (spec 010, FR-003). The window rolls: day by day it forgets.
 */
export const SITTER_PENALTY = { cancellations: 3, days: 90 } as const;
/** The record shown on a sitter's page covers the last year, so an old slip does not follow them forever. */
export const RECORD_DAYS = 365;

export interface Refund {
  /** What goes back to the owner. */
  refundCents: number;
  /** What the sitter is owed before the commission: the rest of the total, so nothing is lost. */
  keptCents: number;
  /** The share the owner gets back, for showing it. */
  percent: number;
  /** The last day on which this share still holds, so the screen can say "until when". */
  holdsUntil: string | null;
}

/**
 * The refund for a cancellation. The sitter always returns everything (FR-003); the owner, by the steps.
 * `today` is the day in Madrid, as in the rest of the product, so there are no hours to argue over.
 */
export function refundFor(
  booking: { from: string; totalCents: number },
  role: Role,
  today: string,
): Refund {
  if (role === 'sitter') {
    return { refundCents: booking.totalCents, keptCents: 0, percent: 100, holdsUntil: null };
  }
  const daysBefore = daysBetween(today, booking.from);
  // The last step has no lower limit, so one always matches.
  const step = OWNER_REFUND_STEPS.find(
    (one) => daysBefore >= one.minDaysBefore,
  ) as (typeof OWNER_REFUND_STEPS)[number];
  const refundCents = Math.round((booking.totalCents * step.percent) / 100);
  return {
    refundCents,
    keptCents: booking.totalCents - refundCents,
    percent: step.percent,
    holdsUntil: Number.isFinite(step.minDaysBefore)
      ? addDays(booking.from, -step.minDaysBefore)
      : null,
  };
}
