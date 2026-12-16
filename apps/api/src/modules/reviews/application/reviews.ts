import type { BookingNotifier } from '../../bookings/application/booking-notifier.port.js';
import type { BookingRepository } from '../../bookings/application/booking-repository.port.js';
import { today } from '../../bookings/domain/dates.js';
import { type ReplyProblem, replyProblem } from '../domain/reply.js';
import {
  canReview,
  type Direction,
  directionOf,
  type Rating,
  type Review,
  revealed,
} from '../domain/review.js';
import type { ReviewRepository, WrittenReview } from './review-repository.port.js';

export type ReviewRefusal = 'NOT_FOUND' | 'NOT_REVIEWABLE' | 'ALREADY_REVIEWED';
export type ReplyRefusal = 'NOT_FOUND' | ReplyProblem | 'ALREADY_REPLIED';

export const REVIEWS_PER_PAGE = 10;

type Said = Pick<Review, 'rating' | 'comment'>;

export class Reviews {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly repository: ReviewRepository,
    private readonly notifier: BookingNotifier,
  ) {}

  /** Where a booking stands for this person: may they write, what was written, how the other is rated. */
  async ofBooking(userId: string, bookingId: string) {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return null;
    const mine = directionOf(userId, booking);
    const written = await this.repository.ofBooking(bookingId);
    const mineWritten = written.find((one) => one.direction === mine);
    const theirs = written.find((one) => one.direction !== mine);
    const other: Direction = mine === 'owner_to_sitter' ? 'owner_to_sitter' : 'sitter_to_owner';
    const aboutThem = mine === 'owner_to_sitter' ? booking.sitterId : booking.ownerId;
    const replies = await this.repository.repliesOf(bookingId);
    const replyTo = (direction: Direction) => {
      const found = replies.find((one) => one.direction === direction && !one.hidden);
      return found
        ? { id: found.id, body: found.body, writtenAt: found.writtenAt.toISOString() }
        : null;
    };
    // The other side's, only once it may be seen. It is about me, so I am the one who may answer it.
    const open = revealed(booking, Boolean(mineWritten && theirs), today());
    const seen = theirs && !theirs.withdrawn && open ? theirs : null;
    const theirsReplied = seen ? replies.some((one) => one.direction === seen.direction) : false;
    const days =
      seen && !theirsReplied
        ? (await this.repository.writtenAt(bookingId)).map(({ direction, at, withdrawn }) => ({
            direction,
            on: today(at),
            withdrawn,
          }))
        : [];
    return {
      canReview: !mineWritten && canReview(booking, today()),
      mine: mineWritten
        ? {
            ...pick(mineWritten),
            withdrawn: mineWritten.withdrawn,
            reply: mineWritten.withdrawn ? null : replyTo(mine),
            canReply: false,
          }
        : null,
      waiting: Boolean(mineWritten) && !open,
      theirs: seen
        ? {
            ...pick(seen),
            comment: seen.commentHidden ? null : seen.comment,
            reply: replyTo(seen.direction),
            canReply:
              !theirsReplied &&
              replyProblem({
                userId,
                booking,
                direction: seen.direction,
                written: days,
                now: today(),
              }) === null,
          }
        : null,
      about: await this.repository.rating(aboutThem, other),
    };
  }
  async write(userId: string, bookingId: string, said: Said): Promise<ReviewRefusal | null> {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return 'NOT_FOUND';
    if (!canReview(booking, today())) return 'NOT_REVIEWABLE';
    const direction = directionOf(userId, booking);
    const added = await this.repository.add({
      ...said,
      id: crypto.randomUUID(),
      bookingId,
      authorId: userId,
      subjectId: direction === 'owner_to_sitter' ? booking.sitterId : booking.ownerId,
      direction,
      comment: said.comment?.trim() || null,
    });
    return added === 'ADDED' ? null : added;
  }

  /** The answer of the person a review is about (spec 016): once, when the review can be read, for a while. */
  async reply(
    userId: string,
    bookingId: string,
    direction: Direction,
    body: string,
  ): Promise<ReplyRefusal | null> {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return 'NOT_FOUND';
    const written = (await this.repository.writtenAt(bookingId)).map(
      ({ direction, at, withdrawn }) => ({
        direction,
        on: today(at),
        withdrawn,
      }),
    );
    const problem = replyProblem({ userId, booking, direction, written, now: today() });
    if (problem) return problem;
    const added = await this.repository.addReply({
      id: crypto.randomUUID(),
      bookingId,
      direction,
      authorId: userId,
      body: body.trim(),
    });
    if (added !== 'ADDED') return added;
    // The author of the review, who is the other party of the booking.
    this.notifier.replied(userId === booking.ownerId ? booking.sitterId : booking.ownerId, booking);
    return null;
  }

  async ofSitter(sitterId: string, page: number) {
    // They go with the profile while the team hides it, and come back with it (spec 018, FR-008).
    if (await this.repository.isHidden(sitterId))
      return { rating: null, hasMore: false, reviews: [] };
    const found = await this.repository.about(
      sitterId,
      'owner_to_sitter',
      REVIEWS_PER_PAGE + 1,
      (page - 1) * REVIEWS_PER_PAGE,
    );
    return {
      rating: (await this.repository.rating(sitterId, 'owner_to_sitter')) satisfies Rating | null,
      hasMore: found.length > REVIEWS_PER_PAGE,
      reviews: found.slice(0, REVIEWS_PER_PAGE),
    };
  }
}

const pick = ({ id, rating, comment, commentHidden }: WrittenReview) => ({
  id,
  rating,
  comment,
  commentHidden,
});
