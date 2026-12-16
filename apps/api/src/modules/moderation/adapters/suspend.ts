import { and, eq, inArray, or, sql } from 'drizzle-orm';
import type { Database } from '../../../database/database.module.js';
import { booking, session, suspension } from '../../../database/schema.js';
import { toBooking } from '../../bookings/adapters/booking-columns.js';
import type { Decided } from '../application/moderation-repository.port.js';

/**
 * Suspends someone, inside the operation that closes the case: a report of how they behaved (spec 011)
 * or of their profile (spec 018). `caseId` is the one their `report_decision` is written with, which is
 * how the review finds out who decided it.
 */
export async function suspend(
  tx: Pick<Database, 'insert' | 'update' | 'delete'>,
  {
    subjectId,
    caseId,
    reason,
    until,
    today,
  }: { subjectId: string; caseId: string; reason: string; until: Date | null; today: string },
): Promise<Decided & { suspensionId: string }> {
  const suspensionId = crypto.randomUUID();
  await tx
    .insert(suspension)
    .values({ id: suspensionId, userId: subjectId, reportId: caseId, reason, until });
  // They are out now, not at their next sign-in.
  await tx.delete(session).where(eq(session.userId, subjectId));
  // What they had coming is cancelled and the owner gets everything back, whoever it was.
  const cancelled = await tx
    .update(booking)
    .set({
      status: 'cancelled',
      cancelledBy: sql`case when ${booking.ownerId} = ${subjectId} then 'owner' else 'sitter' end`,
      cancelledOn: today,
      refundCents: booking.totalCents,
      updatedAt: new Date(),
    })
    .where(
      and(
        or(eq(booking.ownerId, subjectId), eq(booking.sitterId, subjectId)),
        inArray(booking.status, ['requested', 'accepted']),
        sql`${booking.toDate} >= ${today}`,
      ),
    )
    .returning();
  return { subjectId, suspensionId, cancelled: cancelled.map(toBooking) };
}
