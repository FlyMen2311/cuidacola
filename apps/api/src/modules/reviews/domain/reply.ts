import type { Booking } from '../../bookings/domain/booking.js';
import { addDays } from '../../bookings/domain/dates.js';
import { type Direction, REVIEW_WINDOW_DAYS } from './review.js';

/** As long as the review it answers. */
export const MAX_REPLY = 1000;
/** How long the one reviewed has to answer, counted from when the review could first be read. */
export const REPLY_WINDOW_DAYS = 14;

/** The day each review was written, in Madrid time, and whether the team withdrew it since. */
export interface WrittenOn {
  direction: Direction;
  on: string;
  withdrawn: boolean;
}

/**
 * The first day what was written about a booking can be read: when the second side wrote, or the day
 * after the review window closed if only one did. It follows `revealed` in the review domain.
 */
export function visibleFrom(booking: Booking, written: WrittenOn[]): string {
  const days = written.map((one) => one.on).sort();
  return days.length >= 2 ? (days.at(-1) as string) : addDays(booking.to, REVIEW_WINDOW_DAYS + 1);
}

export type ReplyProblem = 'NOT_THE_SUBJECT' | 'NO_REVIEW' | 'NOT_VISIBLE' | 'TOO_LATE';

/**
 * Whether `userId` may answer the review written in `direction`: only the one it is about, only once it
 * can be read (nobody answers what is still hidden), and for a limited time (spec 016, FR-006).
 */
export function replyProblem(args: {
  userId: string;
  booking: Booking;
  direction: Direction;
  written: WrittenOn[];
  now: string;
}): ReplyProblem | null {
  const { userId, booking, direction, written, now } = args;
  const subject = direction === 'owner_to_sitter' ? booking.sitterId : booking.ownerId;
  if (userId !== subject) return 'NOT_THE_SUBJECT';
  if (!written.some((one) => one.direction === direction && !one.withdrawn)) return 'NO_REVIEW';
  const from = visibleFrom(booking, written);
  if (now < from) return 'NOT_VISIBLE';
  if (now > addDays(from, REPLY_WINDOW_DAYS)) return 'TOO_LATE';
  return null;
}
