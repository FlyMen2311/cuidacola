import type { Booking } from '../domain/booking.js';

export abstract class BookingNotifier {
  /** Tells `userId` that the booking has changed. Never fails nor delays the change. */
  abstract notify(userId: string, booking: Booking): void;
  /** Reminds the sitter that somebody is waiting for their answer. */
  abstract answerReminder(userId: string, booking: Booking): void;
  /** Tells the owner that their request lapsed because nobody answered it. */
  abstract unanswered(userId: string, booking: Booking): void;
  /** Tells the sitter that it is paid, and so confirmed: they can count on it. */
  abstract confirmed(userId: string, booking: Booking): void;
  /** Reminds the owner, half way through the time to pay, that the booking is still unpaid. */
  abstract payReminder(userId: string, booking: Booking): void;
  /** Tells `userId` that the booking lapsed for lack of payment and the sitter's dates are free again. */
  abstract lapsed(userId: string, booking: Booking): void;
  /** Invites `userId` to review, the day after the care. */
  abstract careOver(userId: string, booking: Booking): void;
  /** Tells the sitter that their money was sent, and how much. */
  abstract paidOut(userId: string, booking: Booking, paidOutCents: number): void;
  /** Tells `userId` that the person they reviewed answered their review. */
  abstract replied(userId: string, booking: Booking): void;
  /** Tells `userId` that there is something to read, without saying what. */
  abstract newMessage(userId: string, booking: Booking): void;
}
