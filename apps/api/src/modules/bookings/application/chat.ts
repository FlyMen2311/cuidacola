import { chatOpen, MAX_CHAT_PER_MINUTE } from '../domain/chat.js';
import { today } from '../domain/dates.js';
import type { BookingNotifier } from './booking-notifier.port.js';
import type { BookingRepository } from './booking-repository.port.js';
import type { ChatRepository } from './chat-repository.port.js';

export type ChatRefusal = 'NOT_FOUND' | 'CHAT_CLOSED' | 'TOO_FAST';

/** Writing between the two sides of a booking. Anyone else finds nothing. */
export class Chat {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly repository: ChatRepository,
    private readonly notifier: BookingNotifier,
  ) {}

  async read(userId: string, bookingId: string, after?: string) {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return null;
    const messages = await this.repository.list(bookingId, after);
    return { open: chatOpen(booking, today()), messages };
  }

  async write(userId: string, bookingId: string, body: string) {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return 'NOT_FOUND' satisfies ChatRefusal;
    if (!chatOpen(booking, today())) return 'CHAT_CLOSED' satisfies ChatRefusal;
    const added = await this.repository.add(
      { id: crypto.randomUUID(), bookingId, senderId: userId, body },
      MAX_CHAT_PER_MINUTE,
    );
    if (!added) return 'TOO_FAST' satisfies ChatRefusal;
    if (added.first) {
      const reader = userId === booking.ownerId ? booking.sitterId : booking.ownerId;
      this.notifier.newMessage(reader, booking);
    }
    return added.message;
  }

  async markRead(userId: string, bookingId: string, upTo: string): Promise<boolean> {
    if (!(await this.bookings.find(userId, bookingId))) return false;
    await this.repository.markRead(bookingId, userId, upTo);
    return true;
  }
}
