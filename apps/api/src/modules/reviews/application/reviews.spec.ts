import { describe, expect, it } from 'vitest';
import type { BookingNotifier } from '../../bookings/application/booking-notifier.port.js';
import type { BookingRepository } from '../../bookings/application/booking-repository.port.js';
import type { Booking } from '../../bookings/domain/booking.js';
import { addDays, today } from '../../bookings/domain/dates.js';
import type { Direction, Rating, Review } from '../domain/review.js';
import {
  type BookingReply,
  type PublicReview,
  ReviewRepository,
  type WrittenAt,
} from './review-repository.port.js';
import { Reviews } from './reviews.js';

function fakeBookings(booking: Booking | null): BookingRepository {
  return { find: async () => booking } as unknown as BookingRepository;
}

class FakeReviews extends ReviewRepository {
  constructor(
    private readonly reviews: Review[],
    private readonly replies: BookingReply[],
    private readonly dates: WrittenAt[],
  ) {
    super();
  }

  async repliesOf(): Promise<BookingReply[]> {
    return this.replies;
  }

  async hideReply() {
    return false;
  }

  async writtenAt(): Promise<WrittenAt[]> {
    return this.dates;
  }

  async addReply() {
    return 'ADDED' as const;
  }

  async ofBooking(): Promise<Review[]> {
    return this.reviews;
  }

  async add() {
    return 'ADDED' as const;
  }

  async about(): Promise<PublicReview[]> {
    return [];
  }

  async rating(): Promise<Rating | null> {
    return null;
  }
}

const completedBooking = (daysAgo = 2): Booking => ({
  id: 'b1',
  ownerId: 'owner',
  sitterId: 'sitter',
  status: 'accepted',
  service: 'walks',
  from: addDays(today(), -daysAgo),
  to: addDays(today(), -daysAgo),
  pets: [],
  message: null,
  unitCents: 1000,
  totalCents: 1000,
  paid: true,
});

const twoReviews: Review[] = [
  {
    id: 'r1',
    bookingId: 'b1',
    authorId: 'owner',
    subjectId: 'sitter',
    direction: 'owner_to_sitter',
    rating: 4,
    comment: 'Bien',
  },
  {
    id: 'r2',
    bookingId: 'b1',
    authorId: 'sitter',
    subjectId: 'owner',
    direction: 'sitter_to_owner',
    rating: 5,
    comment: 'Genial',
  },
];

const writtenDates = (daysAgo = 1): WrittenAt[] => {
  const at = new Date(`${addDays(today(), -daysAgo)}T12:00:00Z`);
  return [
    { direction: 'owner_to_sitter', at },
    { direction: 'sitter_to_owner', at },
  ];
};

const noNotice = { replied: () => undefined } as unknown as BookingNotifier;

describe('Reviews.ofBooking', () => {
  it('lets the reviewed person reply when visible and not yet answered', async () => {
    const useCase = new Reviews(
      fakeBookings(completedBooking()),
      new FakeReviews(twoReviews, [], writtenDates(1)),
      noNotice,
    );
    const state = await useCase.ofBooking('sitter', 'b1');
    expect(state?.theirs).toEqual({
      rating: 4,
      comment: 'Bien',
      reply: null,
      canReply: true,
    });
    expect(state?.mine?.canReply).toBe(false);
  });

  it('keeps canReply false when a reply was hidden by moderation', async () => {
    const hidden: BookingReply = {
      id: 'reply',
      direction: 'owner_to_sitter',
      body: 'Inapropiada',
      writtenAt: new Date(),
      hidden: true,
    };
    const useCase = new Reviews(
      fakeBookings(completedBooking()),
      new FakeReviews(twoReviews, [hidden], writtenDates(1)),
      noNotice,
    );
    const sitterState = await useCase.ofBooking('sitter', 'b1');
    expect(sitterState?.theirs).toEqual({
      rating: 4,
      comment: 'Bien',
      reply: null,
      canReply: false,
    });
    const ownerState = await useCase.ofBooking('owner', 'b1');
    expect(ownerState?.mine?.reply).toBeNull();
  });

  it('shows a visible reply to both author and subject and disables canReply', async () => {
    const shown: BookingReply = {
      id: 'reply',
      direction: 'owner_to_sitter' as Direction,
      body: 'Gracias',
      writtenAt: new Date('2026-12-13T10:00:00Z'),
      hidden: false,
    };
    const useCase = new Reviews(
      fakeBookings(completedBooking()),
      new FakeReviews(twoReviews, [shown], writtenDates(1)),
      noNotice,
    );
    const sitterState = await useCase.ofBooking('sitter', 'b1');
    expect(sitterState?.theirs).toEqual({
      rating: 4,
      comment: 'Bien',
      reply: { id: 'reply', body: 'Gracias', writtenAt: '2026-12-13T10:00:00.000Z' },
      canReply: false,
    });
    const ownerState = await useCase.ofBooking('owner', 'b1');
    expect(ownerState?.mine?.reply).toEqual({
      id: 'reply',
      body: 'Gracias',
      writtenAt: '2026-12-13T10:00:00.000Z',
    });
  });

  it('disables canReply after the 14-day reply window closes', async () => {
    const useCase = new Reviews(
      fakeBookings(completedBooking(20)),
      new FakeReviews(twoReviews, [], writtenDates(15)),
      noNotice,
    );
    const state = await useCase.ofBooking('sitter', 'b1');
    expect(state?.theirs?.canReply).toBe(false);
  });
});
