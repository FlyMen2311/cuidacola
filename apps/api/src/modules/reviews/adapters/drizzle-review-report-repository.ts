import { Inject, Injectable } from '@nestjs/common';
import {
  aliasedTable,
  and,
  asc,
  count,
  desc,
  eq,
  isNotNull,
  isNull,
  min,
  ne,
  or,
  sql,
  sum,
} from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { commentHidden, visibleReview } from '../../../database/review-visibility.js';
import {
  booking,
  dispute,
  payment,
  profile,
  review,
  reviewReply,
  textDecision,
  textReport,
  user,
} from '../../../database/schema.js';
import {
  type NewReviewReport,
  type ReviewDecision,
  type ReviewFile,
  ReviewReportRepository,
} from '../application/review-report-repository.port.js';
import { ratingOf } from '../domain/review.js';
import {
  measuresInForce,
  type ReviewOutcome,
  type ReviewState,
  type WithdrawalCause,
} from '../domain/review-report.js';

const author = aliasedTable(profile, 'author');
const subject = aliasedTable(profile, 'subject');
const authorUser = aliasedTable(user, 'author_user');
const subjectUser = aliasedTable(user, 'subject_user');
const listed = {
  id: review.id,
  rating: review.rating,
  comment: review.comment,
  commentHidden,
  withdrawn: sql<boolean>`${review.withdrawnAt} is not null`,
  authorName: author.firstName,
  subjectName: subject.firstName,
};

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

  async queue() {
    const since = min(textReport.createdAt);
    const rows = await this.db
      .select({ ...listed, reports: count(), since })
      .from(textReport)
      .innerJoin(review, eq(review.id, textReport.reviewId))
      .innerJoin(author, eq(author.userId, review.authorId))
      .innerJoin(subject, eq(subject.userId, review.subjectId))
      // One that arrived while it was being withdrawn has nothing left to decide.
      .where(and(eq(textReport.status, 'open'), isNull(review.withdrawnAt)))
      .groupBy(review.id, author.firstName, subject.firstName)
      .orderBy(asc(since));
    return rows.map((row) => ({ ...row, since: row.since as Date }));
  }

  async measured(limit: number) {
    // `greatest` skips the one that is empty.
    const measuredAt = sql`greatest(${review.commentHiddenAt}, ${review.withdrawnAt})`.mapWith(
      review.withdrawnAt,
    );
    return this.db
      .select({ ...listed, measuredAt })
      .from(review)
      .innerJoin(author, eq(author.userId, review.authorId))
      .innerJoin(subject, eq(subject.userId, review.subjectId))
      .where(or(isNotNull(review.commentHiddenAt), isNotNull(review.withdrawnAt)))
      .orderBy(desc(measuredAt))
      .limit(limit);
  }

  async file(reviewId: string): Promise<ReviewFile | null> {
    const [row] = await this.db
      .select({
        shown: { ...listed, direction: review.direction, writtenAt: review.createdAt },
        authorId: review.authorId,
        subjectId: review.subjectId,
        reply: { id: reviewReply.id, body: reviewReply.body, hiddenAt: reviewReply.hiddenAt },
        service: booking.service,
        from: booking.fromDate,
        to: booking.toDate,
        payment: payment.status,
        dispute: {
          reason: dispute.reason,
          status: dispute.status,
          openedBy: dispute.openedBy,
        },
      })
      .from(review)
      .innerJoin(booking, eq(booking.id, review.bookingId))
      .innerJoin(author, eq(author.userId, review.authorId))
      .innerJoin(subject, eq(subject.userId, review.subjectId))
      .leftJoin(reviewReply, eq(reviewReply.reviewId, review.id))
      .leftJoin(payment, eq(payment.bookingId, booking.id))
      .leftJoin(dispute, eq(dispute.bookingId, booking.id))
      .where(eq(review.id, reviewId));
    if (!row) return null;
    const { shown, reply, authorId, subjectId } = row;
    const reports = await this.db
      .select({
        reason: textReport.reason,
        details: textReport.details,
        withAccount: sql<boolean>`${textReport.reporterId} is not null`,
        bySubject: sql<boolean>`${textReport.reporterId} is not distinct from ${subjectId}`,
        open: sql<boolean>`${textReport.status} = 'open'`,
        createdAt: textReport.createdAt,
      })
      .from(textReport)
      .where(eq(textReport.reviewId, reviewId))
      .orderBy(asc(textReport.createdAt));
    const decisions = await this.decisions(this.db, reviewId);
    const [others] = await this.db
      .select({ n: count(), total: sum(review.rating).mapWith(Number) })
      .from(review)
      .innerJoin(booking, eq(booking.id, review.bookingId))
      .where(
        and(
          eq(review.subjectId, subjectId),
          eq(review.direction, shown.direction),
          ne(review.id, reviewId),
          visibleReview,
        ),
      );
    const [n, total] = [others?.n ?? 0, others?.total ?? 0];
    return {
      state: {
        authorId,
        subjectId,
        hasComment: shown.comment !== null,
        commentHidden: shown.commentHidden,
        withdrawn: shown.withdrawn,
        measuresBy: measuresInForce(decisions),
        openReports: reports.filter((one) => one.open).length,
      },
      review: shown,
      reply: reply && { id: reply.id, body: reply.body, hidden: reply.hiddenAt !== null },
      booking: {
        service: row.service,
        from: row.from,
        to: row.to,
        payment: row.payment,
        dispute: row.dispute && {
          reason: row.dispute.reason,
          status: row.dispute.status,
          byAuthor: row.dispute.openedBy === authorId,
        },
      },
      rating: { with: ratingOf(n + 1, total + shown.rating), without: ratingOf(n, total) },
      reports,
      decisions,
    };
  }

  async decide<Problem extends string>(
    { reviewId, adminId, outcome, reason, cause }: ReviewDecision,
    check: (state: ReviewState) => Problem | null,
  ) {
    return this.db.transaction(async (tx) => {
      // Holds the review: another decision, or a new report of it, waits until this one is done.
      const [found] = await tx.select().from(review).where(eq(review.id, reviewId)).for('update');
      if (!found) return 'NOT_FOUND' as const;
      const [people] = await tx
        .select({
          authorName: author.firstName,
          authorEmail: authorUser.email,
          subjectName: subject.firstName,
          subjectEmail: subjectUser.email,
        })
        .from(review)
        .innerJoin(author, eq(author.userId, review.authorId))
        .innerJoin(authorUser, eq(authorUser.id, review.authorId))
        .innerJoin(subject, eq(subject.userId, review.subjectId))
        .innerJoin(subjectUser, eq(subjectUser.id, review.subjectId))
        .where(eq(review.id, reviewId));
      if (!people) return 'NOT_FOUND' as const;
      const open = and(eq(textReport.reviewId, reviewId), eq(textReport.status, 'open'));
      const problem = check({
        authorId: found.authorId,
        subjectId: found.subjectId,
        hasComment: found.comment !== null,
        commentHidden: found.commentHiddenAt !== null,
        withdrawn: found.withdrawnAt !== null,
        measuresBy: measuresInForce(await this.decisions(tx, reviewId)),
        openReports: await tx.$count(textReport, open),
      });
      if (problem) return problem;

      const reporters = await tx
        .select({
          email: sql<string>`coalesce(${user.email}, ${textReport.email})`,
          reportedAt: textReport.createdAt,
        })
        .from(textReport)
        .leftJoin(user, eq(user.id, textReport.reporterId))
        .where(
          and(
            outcome === 'restored' ? eq(textReport.reviewId, reviewId) : open,
            // Those without an account are erased some time after the decision (FR-014).
            or(isNotNull(user.email), isNotNull(textReport.email)),
          ),
        );

      const now = new Date();
      await tx.insert(textDecision).values({
        id: crypto.randomUUID(),
        target: 'review',
        targetId: reviewId,
        decidedBy: adminId,
        outcome,
        reason,
        cause,
        rating: found.rating,
      });
      const changes = {
        kept: null,
        comment_hidden: { commentHiddenAt: now },
        withdrawn: { withdrawnAt: now },
        restored: { commentHiddenAt: null, withdrawnAt: null },
      }[outcome];
      if (changes) {
        await tx
          .update(review)
          .set({ ...changes, updatedAt: now })
          .where(eq(review.id, reviewId));
      }
      await tx.update(textReport).set({ status: 'resolved', updatedAt: now }).where(open);
      const { authorName, subjectName, authorEmail, subjectEmail } = people;
      return {
        review: { rating: found.rating, comment: found.comment, authorName, subjectName },
        authorEmail,
        subjectEmail,
        ratingChanged:
          outcome === 'withdrawn' || (outcome === 'restored' && found.withdrawnAt !== null),
        reporters,
      };
    });
  }

  /** The oldest first. */
  private async decisions(db: Pick<Database, 'select'>, reviewId: string) {
    const rows = await db
      .select({
        outcome: textDecision.outcome,
        cause: textDecision.cause,
        reason: textDecision.reason,
        decidedAt: textDecision.decidedAt,
        decidedBy: textDecision.decidedBy,
      })
      .from(textDecision)
      .where(and(eq(textDecision.target, 'review'), eq(textDecision.targetId, reviewId)))
      .orderBy(asc(textDecision.decidedAt));
    return rows.map((row) => ({
      ...row,
      outcome: row.outcome as ReviewOutcome,
      cause: row.cause as WithdrawalCause | null,
    }));
  }
}

/** What is said about a sitter is on their public page; the rest, only in the booking. */
const readableBy = (viewerId: string | null) =>
  or(
    eq(review.direction, 'owner_to_sitter'),
    viewerId ? or(eq(booking.ownerId, viewerId), eq(booking.sitterId, viewerId)) : undefined,
  );
