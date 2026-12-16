import { Inject, Injectable } from '@nestjs/common';
import { and, eq, or } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { visibleReview } from '../../../database/review-visibility.js';
import { booking, review, textReport, user } from '../../../database/schema.js';
import {
  type NewReviewReport,
  ReviewReportRepository,
} from '../application/review-report-repository.port.js';

@Injectable()
export class DrizzleReviewReportRepository extends ReviewReportRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async readable(reviewId: string, viewerId: string | null) {
    const [found] = await this.db
      .select({
        authorId: review.authorId,
        subjectId: review.subjectId,
        authorEmail: user.email,
      })
      .from(review)
      .innerJoin(booking, eq(booking.id, review.bookingId))
      .innerJoin(user, eq(user.id, review.authorId))
      .where(and(eq(review.id, reviewId), visibleReview, readableBy(viewerId)));
    return found ?? null;
  }

  async add(report: NewReviewReport) {
    // The unique indexes decide when two arrive together.
    const added = await this.db
      .insert(textReport)
      .values(report)
      .onConflictDoNothing()
      .returning({ id: textReport.id });
    return added.length > 0 ? ('ADDED' as const) : ('ALREADY_REPORTED' as const);
  }
}

/** What is said about a sitter is on their public page; the rest, only in the booking. */
const readableBy = (viewerId: string | null) =>
  or(
    eq(review.direction, 'owner_to_sitter'),
    viewerId ? or(eq(booking.ownerId, viewerId), eq(booking.sitterId, viewerId)) : undefined,
  );
