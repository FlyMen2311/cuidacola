import { type Booking, shownStatus } from './booking.js';
import { addDays } from './dates.js';

export const MAX_CHAT_LENGTH = 2000;
export const MAX_CHAT_PER_MINUTE = 20;
const DAYS_OPEN_AFTER = 14;

export interface ChatMessage {
  id: string;
  bookingId: string;
  senderId: string;
  body: string;
  sentAt: Date;
}

/** Whether the two sides may still write to each other. Reading is always possible. */
export function chatOpen(booking: Booking, now: string): boolean {
  const status = shownStatus(booking, now);
  // They still have to agree while the payment is pending.
  if (status === 'requested' || status === 'awaiting_payment' || status === 'accepted') return true;
  return status === 'completed' && now <= addDays(booking.to, DAYS_OPEN_AFTER);
}
