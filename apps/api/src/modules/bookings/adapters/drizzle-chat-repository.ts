import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, gt, ne, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { booking, chatMessage } from '../../../database/schema.js';
import { ChatRepository } from '../application/chat-repository.port.js';
import type { ChatMessage } from '../domain/chat.js';
import { unreadBy } from './unread.js';

@Injectable()
export class DrizzleChatRepository extends ChatRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  list(bookingId: string, after?: string): Promise<ChatMessage[]> {
    // Compared inside the database: a date read into JavaScript loses its microseconds.
    const newer = after
      ? sql`(${chatMessage.sentAt}, ${chatMessage.id}) > (select sent_at, id from chat_message where id = ${after} and booking_id = ${bookingId})`
      : undefined;
    return this.db
      .select()
      .from(chatMessage)
      .where(and(eq(chatMessage.bookingId, bookingId), newer))
      .orderBy(asc(chatMessage.sentAt), asc(chatMessage.id));
  }

  add(message: Omit<ChatMessage, 'sentAt'>, perMinute: number) {
    return this.db.transaction(async (tx) => {
      // One writer at a time per booking: the order of the messages is the order they are saved.
      await tx
        .select({ id: booking.id })
        .from(booking)
        .where(eq(booking.id, message.bookingId))
        .for('no key update');
      const [recent] = await tx
        .select({ total: count() })
        .from(chatMessage)
        .where(
          and(
            eq(chatMessage.bookingId, message.bookingId),
            eq(chatMessage.senderId, message.senderId),
            gt(chatMessage.sentAt, sql`clock_timestamp() - interval '1 minute'`),
          ),
        );
      if ((recent?.total ?? 0) >= perMinute) return null;

      const [waiting] = await tx
        .select({ total: count() })
        .from(chatMessage)
        .innerJoin(booking, eq(booking.id, chatMessage.bookingId))
        .where(
          and(
            eq(chatMessage.bookingId, message.bookingId),
            eq(chatMessage.senderId, message.senderId),
            unreadBy(
              sql`case when ${booking.ownerId} = ${message.senderId} then ${booking.sitterId} else ${booking.ownerId} end`,
            ),
          ),
        );
      const [saved] = await tx.insert(chatMessage).values(message).returning();
      return saved ? { message: saved, first: (waiting?.total ?? 0) === 0 } : null;
    });
  }

  async markRead(bookingId: string, readerId: string, upTo: string): Promise<void> {
    const seen = sql`(select sent_at from chat_message where id = ${upTo} and booking_id = ${bookingId} and ${ne(chatMessage.senderId, readerId)})`;
    // `greatest` ignores nulls: an unknown message changes nothing, and reading never goes back.
    await this.db
      .update(booking)
      .set({
        ownerReadAt: sql`case when ${booking.ownerId} = ${readerId} then greatest(${booking.ownerReadAt}, ${seen}) else ${booking.ownerReadAt} end`,
        sitterReadAt: sql`case when ${booking.sitterId} = ${readerId} then greatest(${booking.sitterReadAt}, ${seen}) else ${booking.sitterReadAt} end`,
      })
      .where(eq(booking.id, bookingId));
  }
}
