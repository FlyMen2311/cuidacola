import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { DATABASE, type Database } from '../../../database/database.module.js';
import {
  booking,
  chatMessage,
  profile,
  report,
  reportDecision,
  session,
  suspension,
  user,
} from '../../../database/schema.js';
import { toBooking } from '../../bookings/adapters/booking-columns.js';
import type { Role } from '../../bookings/domain/booking.js';
import {
  type Decided,
  ModerationRepository,
  type QueuedReport,
  type ReportFile,
  type Sanction,
} from '../application/moderation-repository.port.js';
import type { Outcome } from '../domain/moderation.js';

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
      if (sanction.outcome !== 'suspension') return { subjectId: row.subjectId, cancelled: [] };

      await tx.insert(suspension).values({
        id: crypto.randomUUID(),
        userId: row.subjectId,
        reportId,
        reason: sanction.reason.trim(),
        until: sanction.until,
      });
      // They are out now, not at their next sign-in.
      await tx.delete(session).where(eq(session.userId, row.subjectId));
      // What they had coming is cancelled and the owner gets everything back, whoever it was.
      const cancelled = await tx
        .update(booking)
        .set({
          status: 'cancelled',
          cancelledBy: sql`case when ${booking.ownerId} = ${row.subjectId} then 'owner' else 'sitter' end`,
          cancelledOn: today,
          refundCents: booking.totalCents,
          updatedAt: new Date(),
        })
        .where(
          and(
            or(eq(booking.ownerId, row.subjectId), eq(booking.sitterId, row.subjectId)),
            inArray(booking.status, ['requested', 'accepted']),
            sql`${booking.toDate} >= ${today}`,
          ),
        )
        .returning();
      return { subjectId: row.subjectId, cancelled: cancelled.map(toBooking) };
    });
  }

  async lift(suspensionId: string): Promise<boolean> {
    const lifted = await this.db
      .update(suspension)
      .set({ liftedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(suspension.id, suspensionId), isNull(suspension.liftedAt)))
      .returning({ id: suspension.id });
    return lifted.length > 0;
  }

  async emailOf(userId: string): Promise<string | null> {
    const [found] = await this.db
      .select({ email: user.email })
      .from(user)
      .where(eq(user.id, userId));
    return found?.email ?? null;
  }
}
