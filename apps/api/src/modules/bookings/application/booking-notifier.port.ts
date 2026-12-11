import type { Booking } from '../domain/booking.js';

export abstract class BookingNotifier {
  /** Tells `userId` that the booking has changed. Never fails nor delays the change. */
  abstract notify(userId: string, booking: Booking): void;
  /** Tells `userId` that there is something to read, without saying what. */
  abstract newMessage(userId: string, booking: Booking): void;
}
