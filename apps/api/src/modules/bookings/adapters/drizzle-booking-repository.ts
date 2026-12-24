import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, gt, inArray, isNotNull, lt, ne, or, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { DELETED_ACCOUNT } from '../../../database/deleted-account.js';
import {
  booking,
  chatMessage,
  dispute,
  payment,
  pet,
  profile,
  review,
  sitterOffer,
  user,
} from '../../../database/schema.js';
import { type DisputeStatus, mayRespond } from '../../disputes/domain/dispute.js';
import {
  type BookingRecord,
  BookingRepository,
  type Decision,
} from '../application/booking-repository.port.js';
import { type Booking, hasRoom, lapsed, MAX_PENDING, type Role } from '../domain/booking.js';
import { addDays, today } from '../domain/dates.js';
import { toBooking } from './booking-columns.js';
import { unreadBy } from './unread.js';

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

/** A payment that is more than a payment page opened: the money is held, or was already handed over. */
const settled = sql`exists (select 1 from ${payment} where ${payment.bookingId} = ${booking.id} and ${payment.status} <> 'pending')`;

/** What the payment says about these bookings, which the booking itself does not keep. */
async function withPaid(
  db: Database | Transaction,
  rows: (typeof booking.$inferSelect)[],
): Promise<Booking[]> {
  if (rows.length === 0) return [];
  const paid = await db
    .select({ id: payment.bookingId })
    .from(payment)
    .where(
      and(
        inArray(
          payment.bookingId,
          rows.map((row) => row.id),
        ),
        ne(payment.status, 'pending'),
      ),
    );
  const ids = new Set(paid.map((one) => one.id));
  return rows.map((row) => ({ ...toBooking(row), paid: ids.has(row.id) }));
}

const takingPart = (userId: string) =>
  or(eq(booking.ownerId, userId), eq(booking.sitterId, userId));

/** One at a time for anything that depends on what else this person has booked. */
const lock = (tx: Transaction, userId: string) =>
  tx
    .select({ id: user.id })
    .from(user)
    .where(eq(user.id, userId))
    // Not `update`: that would also block anyone inserting a row that points at this person.
    .for('no key update');

@Injectable()
export class DrizzleBookingRepository extends BookingRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  add(wanted: Booking) {
    return this.db.transaction(async (tx) => {
      await lock(tx, wanted.ownerId);
      const pending = and(
        eq(booking.ownerId, wanted.ownerId),
        eq(booking.status, 'requested'),
        // Expired requests no longer count.
        sql`${booking.fromDate} >= ${today()}`,
      );
      const [same] = await tx
        .select({ id: booking.id })
        .from(booking)
        .where(
          and(
            pending,
            eq(booking.sitterId, wanted.sitterId),
            eq(booking.service, wanted.service),
            lt(booking.fromDate, sql`${wanted.to}::date + 1`),
            gt(booking.toDate, sql`${wanted.from}::date - 1`),
          ),
        )
        .limit(1);
      if (same) return 'DUPLICATE_REQUEST' as const;
      const [had] = await tx.select({ total: count() }).from(booking).where(pending);
      if ((had?.total ?? 0) >= MAX_PENDING) return 'TOO_MANY_PENDING' as const;

      const { from, to, ...rest } = wanted;
      await tx.insert(booking).values({ ...rest, fromDate: from, toDate: to });
      return 'ADDED' as const;
    });
  }

  list(userId: string): Promise<BookingRecord[]> {
    return this.read(userId);
  }

  async find(userId: string, id: string): Promise<BookingRecord | null> {
    return (await this.read(userId, id))[0] ?? null;
  }

  async get(id: string): Promise<Booking | null> {
    const [row] = await this.db.select().from(booking).where(eq(booking.id, id));
    return row ? ((await withPaid(this.db, [row]))[0] ?? null) : null;
  }

  private async read(userId: string, id?: string): Promise<BookingRecord[]> {
    const other = sql`case when ${booking.ownerId} = ${userId} then ${booking.sitterId} else ${booking.ownerId} end`;
    const rows = await this.db
      .select({
        booking,
        unread: sql<number>`(
          select count(*) from ${chatMessage}
          where ${chatMessage.bookingId} = ${booking.id}
            and ${chatMessage.senderId} <> ${userId}
            and ${unreadBy(userId)}
        )`.mapWith(Number),
        other: {
          firstName: profile.firstName,
          lastName: profile.lastName,
          city: profile.city,
          photoKey: profile.photoKey,
        },
        dispute: {
          status: dispute.status,
          openedBy: dispute.openedBy,
          response: dispute.response,
          respondBy: dispute.respondBy,
        },
      })
      .from(booking)
      .leftJoin(dispute, eq(dispute.bookingId, booking.id))
      .leftJoin(profile, eq(profile.userId, other))
      .where(and(takingPart(userId), id ? eq(booking.id, id) : undefined))
      .orderBy(asc(booking.fromDate), asc(booking.createdAt), asc(booking.id));

    const bookings = await withPaid(
      this.db,
      rows.map((row) => row.booking),
    );
    const now = new Date();
    const found = rows.map((row, index) => ({
      ...(bookings[index] as Booking),
      // Nothing joins when the person has deleted their account: the booking stays without them.
      other: row.other ?? { firstName: DELETED_ACCOUNT, lastName: '', city: '', photoKey: null },
      unread: row.unread,
      disputeToAnswer:
        row.dispute !== null &&
        mayRespond(
          {
            ...row.dispute,
            status: row.dispute.status as DisputeStatus,
            openedBy: row.dispute.openedBy as Role,
          },
          row.booking.ownerId === userId ? 'owner' : 'sitter',
          now,
        ),
    }));
    const petIds = found.flatMap((one) => one.pets.map((booked) => booked.id));
    const photos = petIds.length
      ? await this.db
          .select({ id: pet.id, ownerId: pet.userId, photoKey: pet.photoKey })
          .from(pet)
          .where(and(inArray(pet.id, petIds), isNotNull(pet.photoKey)))
      : [];
    return found.map((one) => ({
      ...one,
      petPhotos: Object.fromEntries(
        photos
          .filter((photo) => one.pets.some((booked) => booked.id === photo.id))
          .map((photo) => [photo.id, photo.photoKey as string]),
      ),
    }));
  }

  async claimAnswerReminders(): Promise<Booking[]> {
    const rows = await this.db
      .update(booking)
      .set({ answerReminderSentAt: sql`now()` })
      .where(
        and(
          eq(booking.status, 'requested'),
          sql`${booking.answerReminderSentAt} is null`,
          sql`${booking.createdAt} <= now() - interval '12 hours'`,
          sql`${booking.fromDate} >= ${today()}`,
        ),
      )
      .returning();
    return rows.map(toBooking);
  }

  async claimUnanswered(): Promise<Booking[]> {
    const rows = await this.db
      .update(booking)
      .set({ lapseNoticeSentAt: sql`now()` })
      .where(
        and(
          eq(booking.status, 'requested'),
          sql`${booking.lapseNoticeSentAt} is null`,
          sql`${booking.fromDate} = ${addDays(today(), -1)}`,
        ),
      )
      .returning();
    return rows.map(toBooking);
  }

  async claimCareOver() {
    const rows = await this.db
      .update(booking)
      .set({ careOverSentAt: sql`now()` })
      .where(
        and(
          eq(booking.status, 'accepted'),
          sql`${booking.careOverSentAt} is null`,
          sql`${booking.toDate} = ${addDays(today(), -1)}`,
          settled,
          sql`not exists (select 1 from ${dispute} where ${dispute.bookingId} = ${booking.id})`,
        ),
      )
      .returning();
    if (rows.length === 0) return [];
    const written = await this.db
      .select({ bookingId: review.bookingId, authorId: review.authorId })
      .from(review)
      .where(
        inArray(
          review.bookingId,
          rows.map((row) => row.id),
        ),
      );
    return rows.map((row) => ({
      booking: toBooking(row),
      toInvite: [row.ownerId, row.sitterId].filter(
        (id) => !written.some((one) => one.bookingId === row.id && one.authorId === id),
      ),
    }));
  }

  async claimPayReminders(): Promise<Booking[]> {
    const rows = await this.db
      .update(booking)
      .set({ payReminderSentAt: sql`now()` })
      .where(
        and(
          eq(booking.status, 'accepted'),
          sql`${booking.payReminderSentAt} is null`,
          sql`${booking.acceptedAt} <= now() - interval '12 hours'`,
          sql`${booking.acceptedAt} > now() - interval '24 hours'`,
          sql`${booking.fromDate} >= ${today()}`,
          sql`not ${settled}`,
        ),
      )
      .returning();
    return rows.map(toBooking);
  }

  async claimLapses(): Promise<Booking[]> {
    const rows = await this.db
      .update(booking)
      .set({ lapseNoticeSentAt: sql`now()` })
      .where(
        and(
          eq(booking.status, 'accepted'),
          sql`${booking.lapseNoticeSentAt} is null`,
          sql`(${booking.acceptedAt} <= now() - interval '24 hours' or ${booking.fromDate} < ${today()})`,
          sql`not ${settled}`,
        ),
      )
      .returning();
    return rows.map(toBooking);
  }

  async acceptedOf(sitterId: string): Promise<Booking[]> {
    const rows = await this.db
      .select()
      .from(booking)
      .where(and(eq(booking.sitterId, sitterId), eq(booking.status, 'accepted')));
    return (await withPaid(this.db, rows)).filter((one) => !lapsed(one, today()));
  }

  async fits(id: string): Promise<boolean> {
    const [wanted] = await this.db.select().from(booking).where(eq(booking.id, id));
    if (!wanted) return false;
    const [offer] = await this.db
      .select({ maxPets: sitterOffer.maxPets })
      .from(sitterOffer)
      .where(eq(sitterOffer.userId, wanted.sitterId));
    if (!offer) return false;
    const others = await this.db
      .select()
      .from(booking)
      .where(
        and(
          eq(booking.sitterId, wanted.sitterId),
          eq(booking.status, 'accepted'),
          ne(booking.id, id),
        ),
      );
    const keeping = (await withPaid(this.db, others)).filter((one) => !lapsed(one, today()));
    return hasRoom(toBooking(wanted), keeping, offer.maxPets);
  }

  change<Refusal extends string>(
    userId: string,
    id: string,
    decide: (booking: Booking, accepted: Booking[]) => Decision | Refusal,
  ): Promise<Booking | Refusal | 'NOT_FOUND'> {
    return this.db.transaction(async (tx) => {
      const mine = and(eq(booking.id, id), takingPart(userId));
      const [seen] = await tx.select({ sitterId: booking.sitterId }).from(booking).where(mine);
      if (!seen) return 'NOT_FOUND';
      // The sitter first, always: the same order everywhere avoids deadlocks.
      await lock(tx, seen.sitterId);
      const [row] = await tx.select().from(booking).where(mine).for('update');
      if (!row) return 'NOT_FOUND';
      const accepted = await tx
        .select()
        .from(booking)
        .where(
          and(
            eq(booking.sitterId, row.sitterId),
            eq(booking.status, 'accepted'),
            ne(booking.id, id),
          ),
        );

      const [current] = await withPaid(tx, [row]);
      // A booking nobody paid in time has let go of its dates.
      const keeping = (await withPaid(tx, accepted)).filter((one) => !lapsed(one, today()));
      const decided = decide(current as Booking, keeping);
      if (typeof decided === 'string') return decided;
      const [saved] = await tx
        .update(booking)
        .set({
          status: decided.status,
          ...(decided.status === 'accepted' && { acceptedAt: sql`now()` }),
          cancelledBy: decided.cancellation?.by,
          cancelledOn: decided.cancellation?.on,
          refundCents: decided.cancellation?.refundCents,
          updatedAt: sql`now()`,
        })
        .where(eq(booking.id, id))
        .returning({ acceptedAt: booking.acceptedAt });
      return {
        ...(current as Booking),
        status: decided.status,
        // Written just now when it is accepted: the time to pay starts there.
        acceptedAt: saved?.acceptedAt,
        cancellation: decided.cancellation ?? null,
      };
    });
  }
}
