import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, isNull, lte, sql, TransactionRollbackError } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { DELETED_ACCOUNT } from '../../../database/deleted-account.js';
import {
  booking,
  chatMessage,
  dispute,
  disputeDecision,
  disputePhoto,
  payment,
  profile,
  report,
} from '../../../database/schema.js';
import type { Role } from '../../bookings/domain/booking.js';
import { writeEntries } from '../../payments/adapters/ledger-entries.js';
import { settledEntries } from '../../payments/domain/ledger.js';
import {
  type AddPhoto,
  type DisputeFile,
  DisputeRepository,
  type Money,
  type QueuedDispute,
} from '../application/dispute-repository.port.js';
import type { Decision, Dispute, DisputeStatus, Outcome, Reason } from '../domain/dispute.js';
import type { EvidencePhoto } from '../domain/evidence.js';

const toPhoto = (row: typeof disputePhoto.$inferSelect): EvidencePhoto => ({
  id: row.id,
  bookingId: row.bookingId,
  side: row.side as Role,
  key: row.key,
  addedAt: row.createdAt,
});

const toDispute = (row: typeof dispute.$inferSelect): Dispute => ({
  bookingId: row.bookingId,
  openedBy: row.openedBy as Role,
  reason: row.reason as Reason,
  description: row.description,
  status: row.status as DisputeStatus,
  openedAt: row.createdAt,
  respondBy: row.respondBy,
  response: row.response,
  respondedAt: row.respondedAt,
});

@Injectable()
export class DrizzleDisputeRepository extends DisputeRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async queue(): Promise<QueuedDispute[]> {
    const owner = alias(profile, 'owner_profile');
    const sitter = alias(profile, 'sitter_profile');
    const rows = await this.db
      .select({
        dispute,
        amountCents: payment.amountCents,
        ownerName: sql<string>`coalesce(${owner.firstName}, ${DELETED_ACCOUNT})`,
        sitterName: sql<string>`coalesce(${sitter.firstName}, ${DELETED_ACCOUNT})`,
        ownerId: booking.ownerId,
        sitterId: booking.sitterId,
      })
      .from(dispute)
      .innerJoin(booking, eq(booking.id, dispute.bookingId))
      .innerJoin(payment, eq(payment.bookingId, dispute.bookingId))
      .leftJoin(owner, eq(owner.userId, booking.ownerId))
      .leftJoin(sitter, eq(sitter.userId, booking.sitterId))
      .where(inArray(dispute.status, ['open', 'review']))
      .orderBy(asc(dispute.createdAt));
    return rows.map((row) => ({
      bookingId: row.dispute.bookingId,
      reason: row.dispute.reason as Reason,
      openedBy: row.dispute.openedBy as Role,
      openedAt: row.dispute.createdAt,
      respondBy: row.dispute.respondBy,
      amountCents: row.amountCents,
      ownerName: row.ownerName,
      sitterName: row.sitterName,
      review: row.dispute.status === 'review',
    }));
  }

  async file(bookingId: string): Promise<DisputeFile | null> {
    const found = await this.find(bookingId);
    if (!found) return null;
    const owner = alias(profile, 'owner_profile');
    const sitter = alias(profile, 'sitter_profile');
    const [one] = await this.db
      .select({
        booking,
        ownerName: sql<string>`coalesce(${owner.firstName}, ${DELETED_ACCOUNT})`,
        sitterName: sql<string>`coalesce(${sitter.firstName}, ${DELETED_ACCOUNT})`,
      })
      .from(booking)
      .leftJoin(owner, eq(owner.userId, booking.ownerId))
      .leftJoin(sitter, eq(sitter.userId, booking.sitterId))
      .where(eq(booking.id, bookingId));
    if (!one) return null;
    const [money] = await this.db.select().from(payment).where(eq(payment.bookingId, bookingId));
    const messages = await this.db
      .select()
      .from(chatMessage)
      .where(eq(chatMessage.bookingId, bookingId))
      .orderBy(asc(chatMessage.sentAt));
    const reports = await this.db.select().from(report).where(eq(report.bookingId, bookingId));
    const roleOf = (userId: string): Role => (userId === one.booking.ownerId ? 'owner' : 'sitter');
    return {
      dispute: found,
      decisions: await this.decisions(bookingId),
      booking: {
        service: one.booking.service,
        from: one.booking.fromDate,
        to: one.booking.toDate,
        status: one.booking.status,
        totalCents: one.booking.totalCents,
        ownerName: one.ownerName,
        sitterName: one.sitterName,
      },
      payment: money
        ? {
            status: money.status,
            amountCents: money.amountCents,
            refundCents: money.refundCents,
            payoutCents: money.payoutCents,
          }
        : null,
      chat: messages.map((row) => ({
        from: roleOf(row.senderId),
        body: row.body,
        sentAt: row.sentAt,
      })),
      reports: reports.map((row) => ({
        from: roleOf(row.reporterId),
        reason: row.reason,
        details: row.details,
      })),
      photos: await this.photos(bookingId),
    };
  }

  async addPhoto(photo: EvidencePhoto, max: number): Promise<AddPhoto> {
    return this.db.transaction(async (tx) => {
      // Locking the dispute lines the uploads up, so the count below cannot be stale.
      const [row] = await tx
        .select({ status: dispute.status })
        .from(dispute)
        .where(eq(dispute.bookingId, photo.bookingId))
        .for('update');
      if (row?.status !== 'open') return 'CLOSED';
      const [counted] = await tx
        .select({ total: sql<number>`count(*)::int` })
        .from(disputePhoto)
        .where(and(eq(disputePhoto.bookingId, photo.bookingId), eq(disputePhoto.side, photo.side)));
      if ((counted?.total ?? 0) >= max) return 'FULL';
      await tx
        .insert(disputePhoto)
        .values({ id: photo.id, bookingId: photo.bookingId, side: photo.side, key: photo.key });
      return 'ADDED';
    });
  }

  async photos(bookingId: string): Promise<EvidencePhoto[]> {
    const rows = await this.db
      .select()
      .from(disputePhoto)
      .where(eq(disputePhoto.bookingId, bookingId))
      .orderBy(asc(disputePhoto.createdAt));
    return rows.map(toPhoto);
  }

  async photo(bookingId: string, id: string): Promise<EvidencePhoto | null> {
    const [row] = await this.db
      .select()
      .from(disputePhoto)
      .where(and(eq(disputePhoto.bookingId, bookingId), eq(disputePhoto.id, id)));
    return row ? toPhoto(row) : null;
  }

  async removePhoto(bookingId: string, id: string, side: Role): Promise<EvidencePhoto | null> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .select({ status: dispute.status })
        .from(dispute)
        .where(eq(dispute.bookingId, bookingId))
        .for('update');
      if (row?.status !== 'open') return null;
      const [gone] = await tx
        .delete(disputePhoto)
        .where(
          and(
            eq(disputePhoto.bookingId, bookingId),
            eq(disputePhoto.id, id),
            eq(disputePhoto.side, side),
          ),
        )
        .returning();
      return gone ? toPhoto(gone) : null;
    });
  }

  async find(bookingId: string) {
    const [row] = await this.db.select().from(dispute).where(eq(dispute.bookingId, bookingId));
    return row ? toDispute(row) : null;
  }

  async open(one: Dispute) {
    // One statement: it is written only while the money is still held, and only once per booking.
    const result = await this.db.execute(sql`
      insert into dispute (booking_id, opened_by, reason, description, status, respond_by, created_at)
      select ${one.bookingId}, ${one.openedBy}, ${one.reason}, ${one.description}, 'open',
             ${one.respondBy}, ${one.openedAt}
      where exists (select 1 from payment where booking_id = ${one.bookingId} and status = 'held')
      on conflict (booking_id) do nothing
      returning booking_id`);
    if (result.rows.length > 0) return 'OPENED' as const;
    return (await this.find(one.bookingId)) ? ('ALREADY_OPEN' as const) : ('NOT_HELD' as const);
  }

  async respond(bookingId: string, text: string, now: Date) {
    const written = await this.db
      .update(dispute)
      .set({ response: text, respondedAt: now, updatedAt: now })
      .where(
        and(
          eq(dispute.bookingId, bookingId),
          eq(dispute.status, 'open'),
          isNull(dispute.response),
          sql`${dispute.respondBy} >= ${now}`,
        ),
      )
      .returning({ id: dispute.bookingId });
    return written.length > 0;
  }

  async decisions(bookingId: string) {
    const rows = await this.db
      .select()
      .from(disputeDecision)
      .where(eq(disputeDecision.bookingId, bookingId))
      .orderBy(asc(disputeDecision.decidedAt));
    return rows.map(toDecision);
  }

  async decide(one: Decision) {
    return this.db
      .transaction(async (tx) => {
        const closed = await tx
          .update(dispute)
          .set({ status: 'decided', updatedAt: one.decidedAt })
          .where(and(eq(dispute.bookingId, one.bookingId), eq(dispute.status, 'open')))
          .returning({ id: dispute.bookingId });
        if (closed.length === 0) return 'ALREADY_DECIDED' as const;
        const held = await tx
          .select({ id: payment.bookingId })
          .from(payment)
          .where(and(eq(payment.bookingId, one.bookingId), eq(payment.status, 'held')));
        if (held.length === 0) return tx.rollback();
        await tx.insert(disputeDecision).values({ id: crypto.randomUUID(), ...one });
        return 'DECIDED' as const;
      })
      .catch(notHeld);
  }

  async review(one: Decision, money: Money) {
    return this.db
      .transaction(async (tx) => {
        const closed = await tx
          .update(dispute)
          .set({ status: 'resolved', updatedAt: one.decidedAt })
          .where(and(eq(dispute.bookingId, one.bookingId), eq(dispute.status, 'review')))
          .returning({ id: dispute.bookingId });
        if (closed.length === 0) return 'ALREADY_DECIDED' as const;
        const id = crypto.randomUUID();
        if (!(await moveMoney(tx, one.bookingId, money, one.decidedAt, id))) return tx.rollback();
        await tx.insert(disputeDecision).values({ id, ...one });
        return 'DECIDED' as const;
      })
      .catch(notHeld);
  }

  async requestReview(bookingId: string, since: Date) {
    const asked = await this.db.execute(sql`
      update dispute set status = 'review', updated_at = now()
      where booking_id = ${bookingId} and status = 'decided'
        and exists (
          select 1 from dispute_decision
          where booking_id = ${bookingId} and round = 1 and decided_at > ${since}
        )
      returning booking_id`);
    return asked.rows.length > 0;
  }

  async due(before: Date) {
    const rows = await this.db
      .select({ decision: disputeDecision })
      .from(dispute)
      .innerJoin(
        disputeDecision,
        and(eq(disputeDecision.bookingId, dispute.bookingId), eq(disputeDecision.round, 1)),
      )
      .where(and(eq(dispute.status, 'decided'), lte(disputeDecision.decidedAt, before)));
    return rows.map((row) => toDecision(row.decision));
  }

  async finish(bookingId: string, money: Money, now: Date) {
    return this.db
      .transaction(async (tx) => {
        const closed = await tx
          .update(dispute)
          .set({ status: 'resolved', updatedAt: now })
          .where(and(eq(dispute.bookingId, bookingId), eq(dispute.status, 'decided')))
          .returning({ id: dispute.bookingId });
        if (closed.length === 0) return false;
        // The first decision is the one applied: nobody asked to review it.
        const [first] = await tx
          .select({ id: disputeDecision.id })
          .from(disputeDecision)
          .where(and(eq(disputeDecision.bookingId, bookingId), eq(disputeDecision.round, 1)));
        if (!first) return tx.rollback();
        if (!(await moveMoney(tx, bookingId, money, now, first.id))) return tx.rollback();
        return true;
      })
      .catch((error: unknown) => {
        if (error instanceof TransactionRollbackError) return false;
        throw error;
      });
  }
}

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

/**
 * Moves the money held for a booking, once, and writes in the ledger where it went with the decision that sent it
 * there (spec 022): false when it is not held any more. The ledger belongs to payments; it is written here because
 * it has to go in the same transaction as the decision (plan of 022, principle III).
 */
async function moveMoney(
  tx: Transaction,
  bookingId: string,
  money: Money,
  now: Date,
  decisionId: string,
) {
  const [moved] = await tx
    .update(payment)
    .set({
      status: money.status,
      refundCents: money.refundCents,
      feeCents: money.feeCents,
      payoutCents: money.payoutCents,
      updatedAt: now,
    })
    .where(and(eq(payment.bookingId, bookingId), eq(payment.status, 'held')))
    .returning();
  if (!moved) return false;
  await writeEntries(tx, settledEntries(moved, moved, 'dispute', decisionId));
  return true;
}

/** `rollback()` throws: the money was no longer held, and nothing was written. */
function notHeld(error: unknown) {
  if (error instanceof TransactionRollbackError) return 'NOT_HELD' as const;
  throw error;
}

const toDecision = (row: typeof disputeDecision.$inferSelect): Decision => ({
  bookingId: row.bookingId,
  round: row.round === 2 ? 2 : 1,
  decidedBy: row.decidedBy,
  outcome: row.outcome as Outcome,
  refundCents: row.refundCents,
  amountCents: row.amountCents,
  reason: row.reason,
  decidedAt: row.decidedAt,
});
