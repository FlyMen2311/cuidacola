import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { dispute } from '../../../database/schema.js';
import type { Role } from '../../bookings/domain/booking.js';
import { DisputeRepository } from '../application/dispute-repository.port.js';
import type { Dispute, DisputeStatus, Reason } from '../domain/dispute.js';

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
}
