import type { Booking, Status } from '../domain/booking.js';

export interface Person {
  firstName: string;
  lastName: string;
  city: string;
  photoKey: string | null;
}

export interface BookingRecord extends Booking {
  /** The other side, as the person asking sees them. */
  other: Person;
  /** Messages of the other side not read yet. */
  unread: number;
  /** The other side opened a dispute and is still waiting, in time, for this person's version. */
  disputeToAnswer: boolean;
  /** Current photos of the booked pets that still have one. */
  petPhotos: Record<string, string>;
}

/** The new status, and for a cancellation what was decided at that moment. */
export interface Decision {
  status: Status;
  cancellation?: NonNullable<Booking['cancellation']>;
}

export abstract class BookingRepository {
  /** Requests still unanswered twelve hours after they were made, marked so the sitter is told once. */
  abstract claimAnswerReminders(): Promise<Booking[]>;
  /** Requests that lapsed yesterday without an answer; older ones are nobody's news. Each is given once. */
  abstract claimUnanswered(): Promise<Booking[]>;
  /**
   * Paid care that was over yesterday and has no dispute, marked so that it is told once, with who has not
   * reviewed it yet.
   */
  abstract claimCareOver(): Promise<{ booking: Booking; toInvite: string[] }[]>;
  /** Accepted bookings still unpaid halfway through the time to pay, marked so they are told once. */
  abstract claimPayReminders(): Promise<Booking[]>;
  /** Accepted bookings that went unpaid past the deadline or into their first day, marked as told. */
  abstract claimLapses(): Promise<Booking[]>;
  /** Whether the dates of an unpaid, lapsed booking are still free on the sitter's calendar. */
  abstract fits(id: string): Promise<boolean>;
  /** Refuses a second pending request for the same days, and too many pending ones. */
  abstract add(booking: Booking): Promise<'ADDED' | 'DUPLICATE_REQUEST' | 'TOO_MANY_PENDING'>;
  /** Those the person takes part in, soonest first. */
  abstract list(userId: string): Promise<BookingRecord[]>;
  abstract find(userId: string, id: string): Promise<BookingRecord | null>;
  /** What the sitter has accepted and still keeps: not lapsed for lack of payment. */
  abstract acceptedOf(sitterId: string): Promise<Booking[]>;
  /** Any booking, for whoever may look at all of them: an administrator deciding a dispute. */
  abstract get(id: string): Promise<Booking | null>;
  /**
   * Changes the status with the sitter's calendar locked, so that two answers cannot cross.
   * `decide` sees the booking and what the sitter has already accepted.
   */
  abstract change<Refusal extends string>(
    userId: string,
    id: string,
    decide: (booking: Booking, accepted: Booking[]) => Decision | Refusal,
  ): Promise<Booking | Refusal | 'NOT_FOUND'>;
}
