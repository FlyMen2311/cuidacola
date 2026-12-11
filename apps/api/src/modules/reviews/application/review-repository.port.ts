import type { Direction, Rating, Review } from '../domain/review.js';

export interface PublicReview {
  rating: number;
  comment: string | null;
  authorFirstName: string;
  authorLastName: string;
  writtenAt: Date;
}

export abstract class ReviewRepository {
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
