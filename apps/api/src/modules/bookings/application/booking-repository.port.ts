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
  /** Current photos of the booked pets that still have one. */
  petPhotos: Record<string, string>;
}

export abstract class BookingRepository {
  /** Refuses a second pending request for the same days, and too many pending ones. */
  abstract add(booking: Booking): Promise<'ADDED' | 'DUPLICATE_REQUEST' | 'TOO_MANY_PENDING'>;
  /** Those the person takes part in, soonest first. */
  abstract list(userId: string): Promise<BookingRecord[]>;
  abstract find(userId: string, id: string): Promise<BookingRecord | null>;
  /**
   * Changes the status with the sitter's calendar locked, so that two answers cannot cross.
   * `decide` sees the booking and what the sitter has already accepted.
   */
  abstract change<Refusal extends string>(
    userId: string,
    id: string,
    decide: (booking: Booking, accepted: Booking[]) => { status: Status } | Refusal,
  ): Promise<Booking | Refusal | 'NOT_FOUND'>;
}
