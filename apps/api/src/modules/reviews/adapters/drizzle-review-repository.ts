import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, sql, sum } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { visibleReview } from '../../../database/review-visibility.js';
import { booking, profile, review } from '../../../database/schema.js';
import { type PublicReview, ReviewRepository } from '../application/review-repository.port.js';
import { type Direction, type Review, ratingOf } from '../domain/review.js';

@Injectable()
export class DrizzleReviewRepository extends ReviewRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async ofBooking(bookingId: string): Promise<Review[]> {
    const rows = await this.db.select().from(review).where(eq(review.bookingId, bookingId));
    return rows.map((row) => ({ ...row, direction: row.direction as Direction }));
  }

  async add(one: Review) {
    // The unique index decides when two arrive together.
    const added = await this.db
      .insert(review)
      .values(one)
      .onConflictDoNothing()
      .returning({ id: review.id });
    return added.length > 0 ? ('ADDED' as const) : ('ALREADY_REVIEWED' as const);
  }

  about(
    subjectId: string,
    direction: Direction,
    limit: number,
    offset: number,
  ): Promise<PublicReview[]> {
    return this.db
      .select({
        rating: review.rating,
        comment: review.comment,
        authorFirstName: profile.firstName,
        authorLastName: profile.lastName,
        writtenAt: review.createdAt,
      })
      .from(review)
      .innerJoin(booking, eq(booking.id, review.bookingId))
      .innerJoin(profile, eq(profile.userId, review.authorId))
      .where(and(eq(review.subjectId, subjectId), eq(review.direction, direction), visibleReview))
      .orderBy(desc(review.createdAt), desc(review.id))
      .limit(limit)
      .offset(offset);
  }

  async rating(subjectId: string, direction: Direction) {
    const [row] = await this.db
      .select({ n: count(), total: sql<string>`coalesce(${sum(review.rating)}, 0)` })
      .from(review)
      .innerJoin(booking, eq(booking.id, review.bookingId))
      .where(and(eq(review.subjectId, subjectId), eq(review.direction, direction), visibleReview));
    return ratingOf(row?.n ?? 0, Number(row?.total ?? 0));
  }
}
