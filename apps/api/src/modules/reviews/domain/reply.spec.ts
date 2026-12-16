import { describe, expect, it } from 'vitest';
import type { Booking } from '../../bookings/domain/booking.js';
import { MAX_REPLY, replyProblem, visibleFrom } from './reply.js';

const booking = {
  id: 'b',
  ownerId: 'owner',
  sitterId: 'sitter',
  status: 'accepted',
  service: 'boarding',
  from: '2027-03-01',
  to: '2027-03-04',
  pets: [],
  message: null,
  unitCents: 1000,
  totalCents: 3000,
  paid: true,
} as Booking;
// Care ended on 2027-03-04, so the review window (14 days) closes on 2027-03-18.
const both = [
  { direction: 'owner_to_sitter' as const, on: '2027-03-05', withdrawn: false },
  { direction: 'sitter_to_owner' as const, on: '2027-03-06', withdrawn: false },
];
const onlyOwner = [both[0] as (typeof both)[number]];
const ask = (over: Partial<Parameters<typeof replyProblem>[0]> = {}) =>
  replyProblem({
    userId: 'sitter',
    booking,
    direction: 'owner_to_sitter',
    written: both,
    now: '2027-03-06',
    ...over,
  });

describe('visibleFrom', () => {
  it('is the day the second side wrote', () => {
    expect(visibleFrom(booking, both)).toBe('2027-03-06');
  });
  it('is the day after the review window closes when only one side wrote', () => {
    expect(visibleFrom(booking, onlyOwner)).toBe('2027-03-19');
  });
});

describe('replyProblem', () => {
  it('lets the one who was reviewed answer, whichever side that is', () => {
    expect(ask()).toBeNull();
    expect(ask({ userId: 'owner', direction: 'sitter_to_owner' })).toBeNull();
  });
  it('is not for the one who wrote it, nor for anyone else', () => {
    expect(ask({ userId: 'owner' })).toBe('NOT_THE_SUBJECT');
    expect(ask({ userId: 'stranger' })).toBe('NOT_THE_SUBJECT');
  });
  it('needs the review to exist', () => {
    expect(
      ask({ userId: 'owner', written: onlyOwner, direction: 'sitter_to_owner', now: '2027-03-30' }),
    ).toBe('NO_REVIEW');
  });
  it('waits until what was written can be read (nobody answers what is still hidden)', () => {
    expect(ask({ written: onlyOwner, now: '2027-03-10' })).toBe('NOT_VISIBLE');
    expect(ask({ written: onlyOwner, now: '2027-03-19' })).toBeNull();
  });
  it('is not for a review that was withdrawn, which still counts for when the other is read', () => {
    const written = both.map((one) => ({ ...one, withdrawn: one.direction === 'owner_to_sitter' }));
    expect(ask({ written })).toBe('NO_REVIEW');
    expect(ask({ written, userId: 'owner', direction: 'sitter_to_owner' })).toBeNull();
  });
  it('lasts 14 days from when it became visible', () => {
    expect(ask({ now: '2027-03-20' })).toBeNull();
    expect(ask({ now: '2027-03-21' })).toBe('TOO_LATE');
  });
});

describe('MAX_REPLY', () => {
  it('is as long as a review comment', () => {
    expect(MAX_REPLY).toBe(1000);
  });
});
