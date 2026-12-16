import { Inject, Injectable } from '@nestjs/common';
import {
  aliasedTable,
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  min,
  or,
  sql,
} from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { visibleReview } from '../../../database/review-visibility.js';
import {
  booking,
  profile,
  review,
  reviewReply,
  textDecision,
  textReport,
  user,
} from '../../../database/schema.js';
import {
  type NewReplyReport,
  type ReplyDecision,
  type ReplyFile,
  ReplyReportRepository,
} from '../application/reply-report-repository.port.js';
import type { ReplyOutcome, ReplyState } from '../domain/reply-report.js';

const reviewer = aliasedTable(profile, 'reviewer');

@Injectable()
export class DrizzleReplyReportRepository extends ReplyReportRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async readable(replyId: string, viewerId: string | null) {
    const [found] = await this.db
      .select({
        authorId: reviewReply.authorId,
        reviewAuthorId: review.authorId,
        authorEmail: user.email,
      })
      .from(reviewReply)
      .innerJoin(review, eq(review.id, reviewReply.reviewId))
      .innerJoin(booking, eq(booking.id, review.bookingId))
      .innerJoin(user, eq(user.id, reviewReply.authorId))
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
      .insert(textReport)
      .values(report)
      .onConflictDoNothing()
      .returning({ id: textReport.id });
    return added.length > 0 ? ('ADDED' as const) : ('ALREADY_REPORTED' as const);
  }

  async queue() {
    const since = min(textReport.createdAt);
    const rows = await this.db
      .select({
        id: reviewReply.id,
        body: reviewReply.body,
        authorName: profile.firstName,
        reports: count(),
        since,
      })
      .from(textReport)
      .innerJoin(reviewReply, eq(reviewReply.id, textReport.replyId))
      .innerJoin(profile, eq(profile.userId, reviewReply.authorId))
      // One that arrived while the answer was being hidden has nothing left to decide.
      .where(and(eq(textReport.status, 'open'), isNull(reviewReply.hiddenAt)))
      .groupBy(reviewReply.id, profile.firstName)
      .orderBy(asc(since));
    return rows.map((row) => ({ ...row, since: row.since as Date }));
  }

  async hidden(limit: number) {
    const rows = await this.db
      .select({
        id: reviewReply.id,
        body: reviewReply.body,
        authorName: profile.firstName,
        hiddenAt: reviewReply.hiddenAt,
      })
      .from(reviewReply)
      .innerJoin(profile, eq(profile.userId, reviewReply.authorId))
      .where(isNotNull(reviewReply.hiddenAt))
      .orderBy(desc(reviewReply.hiddenAt))
      .limit(limit);
    return rows.map((row) => ({ ...row, hiddenAt: row.hiddenAt as Date }));
  }

  async file(replyId: string): Promise<ReplyFile | null> {
    const [row] = await this.db
      .select({
        reply: reviewReply,
        authorName: profile.firstName,
        rating: review.rating,
        comment: review.comment,
        reviewAuthorId: review.authorId,
        reviewAuthorName: reviewer.firstName,
      })
      .from(reviewReply)
      .innerJoin(review, eq(review.id, reviewReply.reviewId))
      .innerJoin(profile, eq(profile.userId, reviewReply.authorId))
      .innerJoin(reviewer, eq(reviewer.userId, review.authorId))
      .where(eq(reviewReply.id, replyId));
    if (!row) return null;
    const reports = await this.db
      .select({
        reason: textReport.reason,
        details: textReport.details,
        withAccount: sql<boolean>`${textReport.reporterId} is not null`,
        open: sql<boolean>`${textReport.status} = 'open'`,
        createdAt: textReport.createdAt,
      })
      .from(textReport)
      .where(eq(textReport.replyId, replyId))
      .orderBy(asc(textReport.createdAt));
    const decisions = await this.decisions(this.db, replyId);
    const { reply } = row;
    return {
      state: {
        authorId: reply.authorId,
        reviewAuthorId: row.reviewAuthorId,
        hidden: reply.hiddenAt !== null,
        hiddenBy: whoHid(decisions),
        openReports: reports.filter((one) => one.open).length,
      },
      reply: {
        id: reply.id,
        body: reply.body,
        authorName: row.authorName,
        writtenAt: reply.createdAt,
        hidden: reply.hiddenAt !== null,
      },
      review: { rating: row.rating, comment: row.comment, authorName: row.reviewAuthorName },
      reports,
      decisions,
    };
  }

  async decide<Problem extends string>(
    { replyId, adminId, outcome, reason }: ReplyDecision,
    check: (state: ReplyState) => Problem | null,
  ) {
    return this.db.transaction(async (tx) => {
      // Holds the answer: another decision, or a new report of it, waits until this one is done.
      const [reply] = await tx
        .select()
        .from(reviewReply)
        .where(eq(reviewReply.id, replyId))
        .for('update');
      if (!reply) return 'NOT_FOUND' as const;
      const [written] = await tx
        .select({ authorId: review.authorId, replyAuthorEmail: user.email })
        .from(review)
        .innerJoin(user, eq(user.id, reply.authorId))
        .where(eq(review.id, reply.reviewId));
      if (!written) return 'NOT_FOUND' as const;
      const open = and(eq(textReport.replyId, replyId), eq(textReport.status, 'open'));
      const problem = check({
        authorId: reply.authorId,
        reviewAuthorId: written.authorId,
        hidden: reply.hiddenAt !== null,
        hiddenBy: whoHid(await this.decisions(tx, replyId)),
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
            outcome === 'restored' ? eq(textReport.replyId, replyId) : open,
            // Those without an account are erased some time after the decision (FR-017).
            or(isNotNull(user.email), isNotNull(textReport.email)),
          ),
        );

      const now = new Date();
      await tx.insert(textDecision).values({
        id: crypto.randomUUID(),
        target: 'reply',
        targetId: replyId,
        decidedBy: adminId,
        outcome,
        reason,
      });
      if (outcome !== 'kept') {
        await tx
          .update(reviewReply)
          .set({ hiddenAt: outcome === 'hidden' ? now : null, updatedAt: now })
          .where(eq(reviewReply.id, replyId));
      }
      await tx.update(textReport).set({ status: 'resolved', updatedAt: now }).where(open);
      return { author: { email: written.replyAuthorEmail, body: reply.body }, reporters };
    });
  }

  async forgetContacts(months: number) {
    const before = sql`now() - make_interval(months => ${months})`;
    await this.db
      .update(textReport)
      .set({ name: null, email: null })
      .where(
        and(
          isNotNull(textReport.email),
          or(
            // Nothing else changes a report after the decision that closed it.
            and(eq(textReport.status, 'resolved'), lt(textReport.updatedAt, before)),
            // It arrived while the answer was being hidden, so no decision closed it.
            inArray(
              textReport.replyId,
              this.db
                .select({ id: reviewReply.id })
                .from(reviewReply)
                .where(lt(reviewReply.hiddenAt, before)),
            ),
            // The same while a review was being withdrawn. With only its comment hidden it still waits.
            inArray(
              textReport.reviewId,
              this.db.select({ id: review.id }).from(review).where(lt(review.withdrawnAt, before)),
            ),
          ),
        ),
      );
  }

  /** The oldest first. */
  private async decisions(db: Pick<Database, 'select'>, replyId: string) {
    const rows = await db
      .select({
        outcome: textDecision.outcome,
        reason: textDecision.reason,
        decidedAt: textDecision.decidedAt,
        decidedBy: textDecision.decidedBy,
      })
      .from(textDecision)
      .where(and(eq(textDecision.target, 'reply'), eq(textDecision.targetId, replyId)))
      .orderBy(asc(textDecision.decidedAt));
    return rows.map((row) => ({ ...row, outcome: row.outcome as ReplyOutcome }));
  }
}

const whoHid = (decisions: ReplyFile['decisions']): string | null =>
  decisions.findLast((one) => one.outcome === 'hidden')?.decidedBy ?? null;
