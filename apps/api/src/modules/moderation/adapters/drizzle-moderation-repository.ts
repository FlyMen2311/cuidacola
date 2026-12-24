import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { DATABASE, type Database } from '../../../database/database.module.js';
import {
  appeal,
  appealDecision,
  booking,
  chatMessage,
  profile,
  report,
  reportDecision,
  suspension,
  suspensionLift,
  textDecision,
  user,
} from '../../../database/schema.js';
import type { Role } from '../../bookings/domain/booking.js';
import {
  type AppealDecided,
  type AppealFile,
  type AppealView,
  type Decided,
  ModerationRepository,
  type QueuedAppeal,
  type QueuedReport,
  type ReportFile,
  type Sanction,
} from '../application/moderation-repository.port.js';
import type { AppealOutcome, Outcome } from '../domain/moderation.js';
import { suspend } from './suspend.js';

@Injectable()
export class DrizzleModerationRepository extends ModerationRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async queue(): Promise<QueuedReport[]> {
    const rows = await this.db
      .select({
        id: report.id,
        reason: report.reason,
        createdAt: report.createdAt,
        subjectId: report.subjectId,
        reporterId: report.reporterId,
        ownerId: booking.ownerId,
        bookingFrom: booking.fromDate,
        subjectName: profile.firstName,
        subjectCity: profile.city,
      })
      .from(report)
      .innerJoin(profile, eq(profile.userId, report.subjectId))
      .innerJoin(booking, eq(booking.id, report.bookingId))
      .where(eq(report.status, 'open'))
      .orderBy(asc(report.createdAt));
    const counts = await this.reporters(rows.map((row) => row.subjectId));
    return rows.map(({ subjectId, reporterId, ownerId, ...row }) => ({
      ...row,
      from: (reporterId === ownerId ? 'owner' : 'sitter') as Role,
      reporters: counts.get(subjectId) ?? 1,
    }));
  }

  private async reporters(subjects: string[]): Promise<Map<string, number>> {
    if (subjects.length === 0) return new Map();
    const rows = await this.db
      .select({
        subjectId: report.subjectId,
        total: sql<number>`count(distinct ${report.reporterId})::int`,
      })
      .from(report)
      .where(inArray(report.subjectId, subjects))
      .groupBy(report.subjectId);
    return new Map(rows.map((row) => [row.subjectId, row.total]));
  }

  async file(reportId: string): Promise<ReportFile | null> {
    const [row] = await this.db.select().from(report).where(eq(report.id, reportId));
    if (!row) return null;
    const owner = alias(profile, 'owner_profile');
    const sitter = alias(profile, 'sitter_profile');
    const [one] = await this.db
      .select({ booking, ownerName: owner.firstName, sitterName: sitter.firstName })
      .from(booking)
      .innerJoin(owner, eq(owner.userId, booking.ownerId))
      .innerJoin(sitter, eq(sitter.userId, booking.sitterId))
      .where(eq(booking.id, row.bookingId));
    if (!one) return null;
    const roleOf = (userId: string): Role => (userId === one.booking.ownerId ? 'owner' : 'sitter');
    const messages = await this.db
      .select()
      .from(chatMessage)
      .where(eq(chatMessage.bookingId, row.bookingId))
      .orderBy(asc(chatMessage.sentAt));
    const decisions = await this.db
      .select()
      .from(reportDecision)
      .where(eq(reportDecision.reportId, reportId))
      .orderBy(desc(reportDecision.decidedAt));
    const [active] = await this.db
      .select({ id: suspension.id, until: suspension.until })
      .from(suspension)
      .where(
        and(
          eq(suspension.userId, row.subjectId),
          isNull(suspension.liftedAt),
          or(isNull(suspension.until), sql`${suspension.until} > now()`),
        ),
      );
    return {
      report: {
        id: row.id,
        reason: row.reason,
        details: row.details,
        createdAt: row.createdAt,
        status: row.status,
        from: roleOf(row.reporterId),
        about: roleOf(row.subjectId),
      },
      booking: {
        service: one.booking.service,
        from: one.booking.fromDate,
        to: one.booking.toDate,
        status: one.booking.status,
        totalCents: one.booking.totalCents,
        ownerName: one.ownerName,
        sitterName: one.sitterName,
      },
      chat: messages.map((message) => ({
        from: roleOf(message.senderId),
        body: message.body,
        sentAt: message.sentAt,
      })),
      reporters: (await this.reporters([row.subjectId])).get(row.subjectId) ?? 1,
      decisions: decisions.map((decision) => ({
        outcome: decision.outcome as Outcome,
        reason: decision.reason,
        suspendedUntil: decision.suspendedUntil,
        decidedAt: decision.decidedAt,
        decidedBy: decision.decidedBy,
      })),
      suspension: active ?? null,
    };
  }

  async decide(
    adminId: string,
    reportId: string,
    sanction: Sanction,
    today: string,
  ): Promise<Decided | 'NOT_FOUND' | 'ALREADY_DECIDED'> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx.select().from(report).where(eq(report.id, reportId)).for('update');
      if (!row) return 'NOT_FOUND';
      if (row.status !== 'open') return 'ALREADY_DECIDED';
      await tx.insert(reportDecision).values({
        id: crypto.randomUUID(),
        reportId,
        subjectId: row.subjectId,
        decidedBy: adminId,
        outcome: sanction.outcome,
        reason: sanction.reason.trim(),
        suspendedUntil: sanction.until,
      });
      await tx
        .update(report)
        .set({ status: 'resolved', updatedAt: new Date() })
        .where(eq(report.id, reportId));
      if (sanction.outcome !== 'suspension') {
        return { subjectId: row.subjectId, suspensionId: null, cancelled: [] };
      }

      return suspend(tx, {
        subjectId: row.subjectId,
        caseId: reportId,
        reason: sanction.reason.trim(),
        until: sanction.until,
        today,
      });
    });
  }

  async lift(
    adminId: string,
    suspensionId: string,
    reason: string,
  ): Promise<{ email: string | null; reviewClosed: boolean } | null> {
    return this.db.transaction(async (tx) => {
      const pending = and(eq(appeal.suspensionId, suspensionId), eq(appeal.status, 'open'));
      // First the review and then the suspension, in the order that deciding a review takes them.
      await tx.select({ id: appeal.id }).from(appeal).where(pending).for('update');
      const now = new Date();
      const [lifted] = await tx
        .update(suspension)
        .set({ liftedAt: now, updatedAt: now })
        .where(and(eq(suspension.id, suspensionId), isNull(suspension.liftedAt)))
        .returning({ userId: suspension.userId });
      if (!lifted) return null;
      await tx.insert(suspensionLift).values({
        id: crypto.randomUUID(),
        suspensionId,
        liftedBy: adminId,
        reason: reason.trim(),
        liftedAt: now,
      });
      const closed = await tx
        .update(appeal)
        .set({ status: 'closed', updatedAt: now })
        .where(pending)
        .returning({ id: appeal.id });
      const [person] = await tx
        .select({ email: user.email })
        .from(user)
        .where(and(eq(user.id, lifted.userId), isNull(user.deletedAt)));
      return { email: person?.email ?? null, reviewClosed: closed.length > 0 };
    });
  }

  async appealView(
    suspensionId: string,
    db: Pick<Database, 'select'> = this.db,
  ): Promise<AppealView | null> {
    const [row] = await db
      .select({
        reason: suspension.reason,
        until: suspension.until,
        liftedAt: suspension.liftedAt,
        statement: appeal.statement,
        status: appeal.status,
      })
      .from(suspension)
      .leftJoin(appeal, eq(appeal.suspensionId, suspension.id))
      .where(eq(suspension.id, suspensionId));
    if (!row) return null;
    const over = row.liftedAt !== null || (row.until !== null && row.until <= new Date());
    return {
      reason: row.reason,
      until: row.until,
      statement: row.statement,
      closed: over || (row.status !== null && row.status !== 'open'),
    };
  }

  async addAppeal(
    suspensionId: string,
    statement: string,
  ): Promise<'ADDED' | 'ALREADY_APPEALED' | 'CLOSED' | 'NOT_FOUND'> {
    return this.db.transaction(async (tx) => {
      // Nobody lifts it in between, which would leave a review of nothing.
      await tx
        .select({ id: suspension.id })
        .from(suspension)
        .where(eq(suspension.id, suspensionId))
        .for('share');
      const view = await this.appealView(suspensionId, tx);
      if (!view) return 'NOT_FOUND';
      if (view.closed) return 'CLOSED';
      const added = await tx
        .insert(appeal)
        .values({ id: crypto.randomUUID(), suspensionId, statement: statement.trim() })
        .onConflictDoNothing()
        .returning({ id: appeal.id });
      return added.length > 0 ? 'ADDED' : 'ALREADY_APPEALED';
    });
  }

  async appealQueue(): Promise<QueuedAppeal[]> {
    return this.db
      .select({
        id: appeal.id,
        subjectName: profile.firstName,
        subjectCity: profile.city,
        createdAt: appeal.createdAt,
      })
      .from(appeal)
      .innerJoin(suspension, eq(suspension.id, appeal.suspensionId))
      .innerJoin(profile, eq(profile.userId, suspension.userId))
      .where(eq(appeal.status, 'open'))
      .orderBy(asc(appeal.createdAt));
  }

  async appealFile(id: string, adminId: string): Promise<AppealFile | null> {
    const [row] = await this.db
      .select({
        id: appeal.id,
        status: appeal.status,
        statement: appeal.statement,
        createdAt: appeal.createdAt,
        suspensionReason: suspension.reason,
        until: suspension.until,
        reportId: suspension.reportId,
        subjectName: profile.firstName,
      })
      .from(appeal)
      .innerJoin(suspension, eq(suspension.id, appeal.suspensionId))
      .innerJoin(profile, eq(profile.userId, suspension.userId))
      .where(eq(appeal.id, id));
    if (!row) return null;
    const [original] = await this.db
      .select({ decidedBy: reportDecision.decidedBy })
      .from(reportDecision)
      .where(
        and(eq(reportDecision.reportId, row.reportId), eq(reportDecision.outcome, 'suspension')),
      );
    // The case of a suspension made from a reported profile is that decision (spec 018).
    const [fromProfile] = await this.db
      .select({ sitterId: textDecision.targetId })
      .from(textDecision)
      .where(and(eq(textDecision.id, row.reportId), eq(textDecision.target, 'profile')));
    const [decided] = await this.db
      .select()
      .from(appealDecision)
      .where(eq(appealDecision.appealId, id));
    return {
      ...row,
      reportedProfileId: fromProfile?.sitterId ?? null,
      mine: original?.decidedBy === adminId,
      decision: decided
        ? {
            outcome: decided.outcome as AppealOutcome,
            reason: decided.reason,
            decidedAt: decided.decidedAt,
          }
        : null,
    };
  }

  async decideAppeal(
    adminId: string,
    id: string,
    outcome: AppealOutcome,
    reason: string,
  ): Promise<AppealDecided | 'NOT_FOUND' | 'ALREADY_DECIDED' | 'CONFLICT_OF_INTEREST'> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx.select().from(appeal).where(eq(appeal.id, id)).for('update');
      if (!row) return 'NOT_FOUND';
      if (row.status !== 'open') return 'ALREADY_DECIDED';
      const [suspended] = await tx
        .select()
        .from(suspension)
        .where(eq(suspension.id, row.suspensionId));
      if (!suspended) return 'NOT_FOUND';
      const [original] = await tx
        .select({ decidedBy: reportDecision.decidedBy })
        .from(reportDecision)
        .where(
          and(
            eq(reportDecision.reportId, suspended.reportId),
            eq(reportDecision.outcome, 'suspension'),
          ),
        );
      // Whoever suspended cannot be the one who reviews it.
      if (original?.decidedBy === adminId) return 'CONFLICT_OF_INTEREST';
      await tx.insert(appealDecision).values({
        id: crypto.randomUUID(),
        appealId: id,
        decidedBy: adminId,
        outcome,
        reason: reason.trim(),
      });
      await tx
        .update(appeal)
        .set({ status: 'decided', updatedAt: new Date() })
        .where(eq(appeal.id, id));
      if (outcome === 'lifted') {
        await tx
          .update(suspension)
          .set({ liftedAt: new Date(), updatedAt: new Date() })
          .where(and(eq(suspension.id, suspended.id), isNull(suspension.liftedAt)));
      }
      const [found] = await tx
        .select({ email: user.email })
        .from(user)
        .where(eq(user.id, suspended.userId));
      return { subjectId: suspended.userId, email: found?.email ?? null, outcome };
    });
  }

  async emailOf(userId: string): Promise<string | null> {
    const [found] = await this.db
      .select({ email: user.email })
      .from(user)
      .where(eq(user.id, userId));
    return found?.email ?? null;
  }
}
