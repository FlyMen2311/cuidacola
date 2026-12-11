import { sql } from 'drizzle-orm';
import { review } from './schema.js';

/** The day it is in Madrid, the same "today" as the rest of the product. */
export const madridToday = sql`(now() at time zone 'Europe/Madrid')::date`;

/**
 * A review is seen once both sides have written theirs, or when the time to write has run out.
 * Needs `review` and `booking` in the query. The days are those of `REVIEW_WINDOW_DAYS`.
 */
export const visibleReview = sql`(
  exists (
    select 1 from review other
    where other.booking_id = ${review.bookingId} and other.direction <> ${review.direction}
  )
  or booking.to_date + 14 < ${madridToday}
)`;
