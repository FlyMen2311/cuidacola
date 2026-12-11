import { type SQL, sql } from 'drizzle-orm';
import { booking, chatMessage } from '../../../database/schema.js';

/** Whether a message is newer than what the reader has seen. Needs the booking joined or outer. */
export const unreadBy = (reader: SQL | string) =>
  sql`${chatMessage.sentAt} > coalesce(case when ${booking.ownerId} = ${reader} then ${booking.ownerReadAt} else ${booking.sitterReadAt} end, '-infinity')`;
