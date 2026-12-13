import { Inject, Injectable } from '@nestjs/common';
import { and, eq, notExists, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { booking, dispute, payment } from '../../../database/schema.js';
import { toBooking } from '../../bookings/adapters/booking-columns.js';
import { type HeldPayment, PaymentRepository } from '../application/payment-repository.port.js';
import type { Payment, PaymentStatus } from '../domain/payment.js';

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
    const added = await this.db
      .insert(payment)
      .values(one)
      .onConflictDoNothing()
      .returning({ id: payment.bookingId });
    return added.length > 0 ? ('ADDED' as const) : ('ALREADY_PAID' as const);
  }

  async confirm(bookingId: string, reference: string) {
    const done = await this.db
      .update(payment)
      .set({ status: 'held', reference, updatedAt: new Date() })
      .where(and(eq(payment.bookingId, bookingId), eq(payment.status, 'pending')))
      .returning({ id: payment.bookingId });
    return done.length > 0;
  }

  async abandon(bookingId: string, checkout: string) {
    const gone = await this.db
      .delete(payment)
      .where(
        and(
          eq(payment.bookingId, bookingId),
          eq(payment.status, 'pending'),
          eq(payment.reference, checkout),
        ),
      )
      .returning({ id: payment.bookingId });
    return gone.length > 0;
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
    settled?: { refundCents: number; feeCents: number; payoutCents: number },
  ) {
    const closed = await this.db
      .update(payment)
      .set({ status, ...settled, updatedAt: new Date() })
      .where(and(eq(payment.bookingId, bookingId), eq(payment.status, 'held')))
      .returning({ id: payment.bookingId });
    return closed.length > 0;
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
