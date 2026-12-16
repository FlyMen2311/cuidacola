import type { Direction, Rating, Review } from '../domain/review.js';

export interface PublicReview {
  rating: number;
  comment: string | null;
  authorFirstName: string;
  authorLastName: string;
  writtenAt: Date;
  /** What the person reviewed answered, unless the team hid it. */
  reply: { id: string; body: string; writtenAt: Date } | null;
}

/** An answer written on a booking; if `hidden`, it is never shown, yet it still counts as answered. */
export interface BookingReply {
  id: string;
  direction: Direction;
  body: string;
  writtenAt: Date;
  hidden: boolean;
}

/** When each side wrote about a booking, so the answers know when a review could first be read. */
export interface WrittenAt {
  direction: Direction;
  at: Date;
}

export abstract class ReviewRepository {
  /** The answers of a booking, one per review at most (including hidden ones, so callers know not to offer a second). */
  abstract repliesOf(bookingId: string): Promise<BookingReply[]>;
  /** Hides the answer to a review from everyone; false when there is none (or it already is). */
  abstract hideReply(bookingId: string, direction: Direction): Promise<boolean>;
  /** When each side wrote about a booking. */
  abstract writtenAt(bookingId: string): Promise<WrittenAt[]>;
  /** Saves the answer to the review written in `direction`; one per review, whatever arrives together. */
  abstract addReply(reply: {
    id: string;
    bookingId: string;
    direction: Direction;
    authorId: string;
    body: string;
  }): Promise<'ADDED' | 'ALREADY_REPLIED' | 'NO_REVIEW'>;
  /** What each side wrote about one booking. */
  abstract ofBooking(bookingId: string): Promise<Review[]>;
  abstract add(review: Review): Promise<'ADDED' | 'ALREADY_REVIEWED'>;
  /** Only those already visible, newest first. */
  abstract about(
    subjectId: string,
    direction: Direction,
    limit: number,
    offset: number,
  ): Promise<PublicReview[]>;
  abstract rating(subjectId: string, direction: Direction): Promise<Rating | null>;
}
