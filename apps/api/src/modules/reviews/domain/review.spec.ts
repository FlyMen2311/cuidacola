import { describe, expect, it } from 'vitest';
import type { Booking, Status } from '../../bookings/domain/booking.js';
import { canReview, directionOf, ratingOf, revealed, smoothed } from './review.js';

const booking = (status: Status) =>
  ({
    status,
    paid: true,
    ownerId: 'o',
    sitterId: 's',
    from: '2027-03-01',
    to: '2027-03-04',
  }) as Booking;

describe('review', () => {
  it('is written by whoever took part, about the other', () => {
    expect(directionOf('o', booking('accepted'))).toBe('owner_to_sitter');
    expect(directionOf('s', booking('accepted'))).toBe('sitter_to_owner');
  });

  it.each([
    ['accepted', '2027-03-04', false],
    ['accepted', '2027-03-05', true],
    ['accepted', '2027-03-18', true],
    ['accepted', '2027-03-19', false],
    ['declined', '2027-03-10', false],
    ['requested', '2027-03-10', false],
  ] as const)('%s on %s may be reviewed: %s', (status, now, may) => {
    expect(canReview(booking(status), now)).toBe(may);
  });

  it('is seen when both wrote, or the time is up', () => {
    expect(revealed(booking('accepted'), false, '2027-03-10')).toBe(false);
    expect(revealed(booking('accepted'), true, '2027-03-10')).toBe(true);
    expect(revealed(booking('accepted'), false, '2027-03-19')).toBe(true);
  });

  it('averages to one decimal, and says nothing without reviews', () => {
    expect(ratingOf(3, 14)).toEqual({ average: 4.7, count: 3 });
    expect(ratingOf(0, 0)).toBeNull();
  });

  it('does not let one five beat many good ones', () => {
    expect(smoothed(1, 5)).toBeLessThan(smoothed(20, 19 * 5));
    expect(smoothed(0, 0)).toBeCloseTo(4.2);
  });
});
