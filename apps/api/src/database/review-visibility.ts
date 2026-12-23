import { sql } from 'drizzle-orm';
import { REVIEW_WINDOW_DAYS } from '../modules/reviews/domain/review.js';
import { review } from './schema.js';

/** The day it is in Madrid, the same "today" as the rest of the product. */
export const madridToday = sql`(now() at time zone 'Europe/Madrid')::date`;

/**
 * A review is seen once both sides have written theirs, or when the time to write has run out.
 * One that the team withdrew is not seen at all, but still counts as written for the other side, so a
 * measure never hides nor reveals what the other one said (spec 017, FR-009).
 * Needs `review` and `booking` in the query.
 */
export const visibleReview = sql`(${review.withdrawnAt} is null and (
  exists (
    select 1 from review other
    where other.booking_id = ${review.bookingId} and other.direction <> ${review.direction}
  )
  or booking.to_date + ${sql.raw(String(REVIEW_WINDOW_DAYS))} < ${madridToday}
))`;

/** Whether the team hid the comment. The stars are still seen and count. */
export const commentHidden = sql<boolean>`${review.commentHiddenAt} is not null`;

/** The comment as anyone but its author reads it. */
export const shownComment = sql<
  string | null
>`case when ${review.commentHiddenAt} is null then ${review.comment} end`;
