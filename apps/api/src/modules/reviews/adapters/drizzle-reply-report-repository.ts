import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, or } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { visibleReview } from '../../../database/review-visibility.js';
import { booking, replyReport, review, reviewReply } from '../../../database/schema.js';
import {
  type NewReplyReport,
  ReplyReportRepository,
} from '../application/reply-report-repository.port.js';

@Injectable()
export class DrizzleReplyReportRepository extends ReplyReportRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async readable(replyId: string, viewerId: string | null) {
    const [found] = await this.db
      .select({ authorId: reviewReply.authorId, reviewAuthorId: review.authorId })
      .from(reviewReply)
      .innerJoin(review, eq(review.id, reviewReply.reviewId))
      .innerJoin(booking, eq(booking.id, review.bookingId))
      .where(
        and(
          eq(reviewReply.id, replyId),
          isNull(reviewReply.hiddenAt),
          visibleReview,
          // What is said about a sitter is on their public page; the rest, only in the booking.
          or(
            eq(review.direction, 'owner_to_sitter'),
            viewerId
              ? or(eq(booking.ownerId, viewerId), eq(booking.sitterId, viewerId))
              : undefined,
          ),
        ),
      );
    return found ?? null;
  }

  async add(report: NewReplyReport) {
    // The unique indexes decide when two arrive together.
    const added = await this.db
      .insert(replyReport)
      .values(report)
      .onConflictDoNothing()
      .returning({ id: replyReport.id });
    return added.length > 0 ? ('ADDED' as const) : ('ALREADY_REPORTED' as const);
  }
}
