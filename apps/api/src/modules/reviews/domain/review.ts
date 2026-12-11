import { type Booking, shownStatus } from '../../bookings/domain/booking.js';
import { addDays } from '../../bookings/domain/dates.js';

export const DIRECTIONS = ['owner_to_sitter', 'sitter_to_owner'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export const REVIEW_WINDOW_DAYS = 14;
export const MAX_COMMENT = 1000;
/** What someone with no reviews is assumed to be worth, and how many reviews that assumption counts. */
export const PRIOR_MEAN = 4.2;
export const PRIOR_WEIGHT = 3;

export interface Review {
  id: string;
  bookingId: string;
  authorId: string;
  subjectId: string;
  direction: Direction;
  rating: number;
  comment: string | null;
}

export interface Rating {
  average: number;
  count: number;
}

export const directionOf = (userId: string, booking: Booking): Direction =>
  userId === booking.ownerId ? 'owner_to_sitter' : 'sitter_to_owner';

/** Only after the care has taken place, and for a while. */
export function canReview(booking: Booking, now: string): boolean {
  return (
    shownStatus(booking, now) === 'completed' && now <= addDays(booking.to, REVIEW_WINDOW_DAYS)
  );
}

/** Whether what one side wrote may be read by the other. */
export const revealed = (booking: Booking, bothWrote: boolean, now: string) =>
  bothWrote || now > addDays(booking.to, REVIEW_WINDOW_DAYS);

export function ratingOf(count: number, total: number): Rating | null {
  return count === 0 ? null : { average: Math.round((total / count) * 10) / 10, count };
}

/** The mean pulled towards the prior, less so the more reviews there are. */
export const smoothed = (count: number, total: number) =>
  (PRIOR_MEAN * PRIOR_WEIGHT + total) / (PRIOR_WEIGHT + count);
