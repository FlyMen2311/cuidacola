import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, isNull, sql, sum } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { isHidden } from '../../../database/profile-visibility.js';
import { commentHidden, shownComment, visibleReview } from '../../../database/review-visibility.js';
import { booking, profile, review, reviewReply } from '../../../database/schema.js';
import {
  type BookingReply,
  type PublicReview,
  ReviewRepository,
  type WrittenAt,
  type WrittenReview,
} from '../application/review-repository.port.js';
import { type Direction, type Review, ratingOf } from '../domain/review.js';

@Injectable()
export class DrizzleReviewRepository extends ReviewRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async ofBooking(bookingId: string): Promise<WrittenReview[]> {
    const rows = await this.db.select().from(review).where(eq(review.bookingId, bookingId));
    return rows.map(({ commentHiddenAt, withdrawnAt, ...row }) => ({
      ...row,
      direction: row.direction as Direction,
      commentHidden: commentHiddenAt !== null,
      withdrawn: withdrawnAt !== null,
    }));
  }

  async repliesOf(bookingId: string): Promise<BookingReply[]> {
    const rows = await this.db
      .select({
        id: reviewReply.id,
        direction: review.direction,
        body: reviewReply.body,
        writtenAt: reviewReply.createdAt,
        hiddenAt: reviewReply.hiddenAt,
      })
      .from(reviewReply)
      .innerJoin(review, eq(review.id, reviewReply.reviewId))
      .where(eq(review.bookingId, bookingId));
    return rows.map(({ hiddenAt, ...row }) => ({
      ...row,
      direction: row.direction as Direction,
      hidden: hiddenAt !== null,
    }));
  }

  async writtenAt(bookingId: string): Promise<WrittenAt[]> {
    const rows = await this.db
      .select({
        direction: review.direction,
        at: review.createdAt,
        withdrawn: sql<boolean>`${review.withdrawnAt} is not null`,
      })
      .from(review)
      .where(eq(review.bookingId, bookingId));
    return rows.map((row) => ({ ...row, direction: row.direction as Direction }));
  }

  async addReply(reply: {
    id: string;
    bookingId: string;
    direction: Direction;
    authorId: string;
    body: string;
  }) {
    const [written] = await this.db
      .select({ id: review.id })
      .from(review)
      .where(
        and(
          eq(review.bookingId, reply.bookingId),
          eq(review.direction, reply.direction),
          isNull(review.withdrawnAt),
        ),
      );
    if (!written) return 'NO_REVIEW' as const;
    // The unique index decides when two arrive together.
    const added = await this.db
      .insert(reviewReply)
      .values({ id: reply.id, reviewId: written.id, authorId: reply.authorId, body: reply.body })
      .onConflictDoNothing()
      .returning({ id: reviewReply.id });
    return added.length > 0 ? ('ADDED' as const) : ('ALREADY_REPLIED' as const);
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

  isHidden(sitterId: string): Promise<boolean> {
    return isHidden(this.db, sitterId);
  }

  async about(
    subjectId: string,
    direction: Direction,
    limit: number,
    offset: number,
  ): Promise<PublicReview[]> {
    const rows = await this.db
      .select({
        id: review.id,
        rating: review.rating,
        comment: shownComment,
        commentHidden,
        authorFirstName: profile.firstName,
        authorLastName: profile.lastName,
        writtenAt: review.createdAt,
        replyId: reviewReply.id,
        replyBody: reviewReply.body,
        replyAt: reviewReply.createdAt,
      })
      .from(review)
      .innerJoin(booking, eq(booking.id, review.bookingId))
      .innerJoin(profile, eq(profile.userId, review.authorId))
      .leftJoin(reviewReply, and(eq(reviewReply.reviewId, review.id), isNull(reviewReply.hiddenAt)))
      .where(and(eq(review.subjectId, subjectId), eq(review.direction, direction), visibleReview))
      .orderBy(desc(review.createdAt), desc(review.id))
      .limit(limit)
      .offset(offset);
    return rows.map(({ replyId, replyBody, replyAt, ...one }) => ({
      ...one,
      reply:
        replyId !== null && replyBody !== null && replyAt !== null
          ? { id: replyId, body: replyBody, writtenAt: replyAt }
          : null,
    }));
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
