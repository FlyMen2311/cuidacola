import type { Booking } from '../../bookings/domain/booking.js';

/** Tells the people involved, by mail. What happened has happened whether or not the mail goes out. */
export abstract class DisputeNotifier {
  /** To the side that did not open it: what to do and until when. */
  abstract opened(userId: string, booking: Booking, respondBy: Date): void;
  /** To the side that opened it: the other version is in. */
  abstract responded(userId: string, booking: Booking): void;
}
