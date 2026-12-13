import type { Direction, Rating, Review } from '../domain/review.js';

export interface PublicReview {
  rating: number;
  comment: string | null;
  authorFirstName: string;
  authorLastName: string;
  writtenAt: Date;
  /** What the person reviewed answered, unless the team hid it. */
  reply: { body: string; writtenAt: Date } | null;
}

/** An answer that may be shown: the team has not hidden it. */
export interface ShownReply {
  direction: Direction;
  body: string;
  writtenAt: Date;
}

/** When each side wrote about a booking, so the answers know when a review could first be read. */
export interface WrittenAt {
  direction: Direction;
  at: Date;
}

export abstract class ReviewRepository {
  /** The answers of a booking that may be shown, one per review at most. */
  abstract repliesOf(bookingId: string): Promise<ShownReply[]>;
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
