import { Inject, Injectable } from '@nestjs/common';
import { and, eq, notExists, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { booking, dispute, payment } from '../../../database/schema.js';
import { toBooking } from '../../bookings/adapters/booking-columns.js';
import { type HeldPayment, PaymentRepository } from '../application/payment-repository.port.js';
import { heldEntries, returnedEntries, settledEntries } from '../domain/ledger.js';
import type { Payment, PaymentStatus } from '../domain/payment.js';
import { writeEntries } from './ledger-entries.js';

const toPayment = (row: typeof payment.$inferSelect): Payment => ({
  ...row,
  status: row.status as PaymentStatus,
});

@Injectable()
export class DrizzlePaymentRepository extends PaymentRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async find(bookingId: string) {
    const [row] = await this.db.select().from(payment).where(eq(payment.bookingId, bookingId));
    return row ? toPayment(row) : null;
  }

  async add(one: Payment) {
    return this.db.transaction(async (tx) => {
      const added = await tx
        .insert(payment)
        .values(one)
        .onConflictDoNothing()
        .returning({ id: payment.bookingId });
      if (added.length === 0) return 'ALREADY_PAID' as const;
      if (one.status === 'held') await writeEntries(tx, heldEntries(one));
      return 'ADDED' as const;
    });
  }

  async confirm(bookingId: string, reference: string) {
    return this.db.transaction(async (tx) => {
      const [held] = await tx
        .update(payment)
        .set({ status: 'held', reference, updatedAt: new Date() })
        .where(and(eq(payment.bookingId, bookingId), eq(payment.status, 'pending')))
        .returning();
      if (!held) return false;
      await writeEntries(tx, heldEntries(held));
      return true;
    });
  }

  async abandon(
    bookingId: string,
    checkout: string,
    late?: { reference: string; amountCents: number },
  ) {
    return this.db.transaction(async (tx) => {
      const gone = await tx
        .delete(payment)
        .where(
          and(
            eq(payment.bookingId, bookingId),
            eq(payment.status, 'pending'),
            eq(payment.reference, checkout),
          ),
        )
        .returning({ id: payment.bookingId });
      if (gone.length === 0) return false;
      if (late) await writeEntries(tx, returnedEntries({ bookingId, ...late }, 'late'));
      return true;
    });
  }

  async returned(bookingId: string, reference: string, amountCents: number) {
    await writeEntries(
      this.db,
      returnedEntries({ bookingId, reference, amountCents }, 'duplicate'),
    );
  }

  async retarget(bookingId: string, checkout: string) {
    const done = await this.db
      .update(payment)
      .set({ reference: checkout, updatedAt: new Date() })
      .where(and(eq(payment.bookingId, bookingId), eq(payment.status, 'pending')))
      .returning({ id: payment.bookingId });
    return done.length > 0;
  }

  async close(
    bookingId: string,
    status: Exclude<PaymentStatus, 'held' | 'pending'>,
    cause: 'due' | 'cancellation',
    settled?: { refundCents: number; feeCents: number; payoutCents: number },
  ) {
    return this.db.transaction(async (tx) => {
      const [closed] = await tx
        .update(payment)
        .set({ status, ...settled, updatedAt: new Date() })
        .where(and(eq(payment.bookingId, bookingId), eq(payment.status, 'held')))
        .returning();
      if (!closed) return false;
      // The figures written are those the payment kept, so the ledger and the payment cannot disagree.
      await writeEntries(tx, settledEntries(closed, closed, cause));
      return true;
    });
  }

  async frozen(bookingId: string) {
    const [row] = await this.db
      .select({ id: dispute.bookingId })
      .from(dispute)
      .where(eq(dispute.bookingId, bookingId));
    return Boolean(row);
  }

  async held(bookingId?: string): Promise<HeldPayment[]> {
    const rows = await this.db
      .select({ payment, booking })
      .from(payment)
      .innerJoin(booking, eq(booking.id, payment.bookingId))
      .where(
        and(
          eq(payment.status, 'held'),
          bookingId ? eq(payment.bookingId, bookingId) : undefined,
          // Money under dispute stays where it is until an administrator decides (spec 010, FR-006).
          notExists(
            this.db
              .select({ one: sql`1` })
              .from(dispute)
              .where(eq(dispute.bookingId, payment.bookingId)),
          ),
        ),
      );
    return rows.map((row) => ({
      payment: toPayment(row.payment),
      booking: toBooking(row.booking),
    }));
  }
}
