import { describe, expect, it } from 'vitest';
import type { SitterOffer } from '../../sitters/domain/sitter-offer.js';
import {
  type Booking,
  choices,
  daysOf,
  hasRoom,
  lapsed,
  payDeadline,
  requestProblem,
  shownStatus,
} from './booking.js';
import { today, weekday } from './dates.js';

const offer: SitterOffer = {
  description: '',
  prices: { boarding: 1800, visits: null, walks: 950 },
  pets: ['dog'],
  dogSizes: ['medium'],
  maxPets: 2,
  weekdays: [1, 2, 3, 4, 5],
};
const toby = {
  id: '1',
  name: 'Toby',
  species: 'dog' as const,
  size: 'medium' as const,
  birthYear: null,
  notes: null,
};
// 2027-03-01 is a Monday.
const stay = { service: 'boarding' as const, from: '2027-03-01', to: '2027-03-04' };
const booking: Booking = {
  ...stay,
  id: 'b',
  ownerId: 'o',
  sitterId: 's',
  status: 'requested',
  pets: [toby],
  message: null,
  unitCents: 1800,
  totalCents: 5400,
};
const now = '2027-02-20';

describe('booking', () => {
  it('counts nights when boarding and days otherwise', () => {
    expect(daysOf(stay)).toEqual(['2027-03-01', '2027-03-02', '2027-03-03']);
    expect(daysOf({ ...stay, service: 'walks' })).toHaveLength(4);
    expect(weekday('2027-03-07')).toBe(7);
  });

  it('knows the day in Madrid', () => {
    expect(today(new Date('2027-03-01T23:30:00Z'))).toBe('2027-03-02');
  });

  it('accepts what the sitter offers', () => {
    expect(requestProblem(stay, [toby], offer, now)).toBeNull();
  });

  it.each([
    [{ from: '2027-02-19' }, 'DATES'],
    [{ to: '2027-03-01' }, 'DATES'],
    [{ from: '2027-02-30' }, 'DATES'],
    [{ to: '2027-06-01' }, 'DATES'],
    [{ service: 'visits' as const }, 'SERVICE_NOT_OFFERED'],
    // Friday to Monday sleeps over the weekend.
    [{ from: '2027-03-05', to: '2027-03-08' }, 'DAY_NOT_AVAILABLE'],
  ])('refuses %o', (change, problem) => {
    expect(requestProblem({ ...stay, ...change }, [toby], offer, now)).toBe(problem);
  });

  it('refuses animals the sitter does not take, and too many', () => {
    const cat = { ...toby, species: 'cat' as const, size: null };
    expect(requestProblem(stay, [cat], offer, now)).toBe('PET_NOT_ACCEPTED');
    expect(requestProblem(stay, [{ ...toby, size: 'large' }], offer, now)).toBe('PET_NOT_ACCEPTED');
    expect(requestProblem(stay, [toby, toby, toby], offer, now)).toBe('TOO_MANY_PETS');
  });

  it('fills up night by night, and the departure day is free', () => {
    const two = { ...booking, pets: [toby, toby], status: 'accepted' as const };
    expect(hasRoom(booking, [two], 2)).toBe(false);
    expect(hasRoom(booking, [{ ...two, from: '2027-03-04', to: '2027-03-05' }], 2)).toBe(true);
    expect(hasRoom({ ...booking, service: 'walks' }, [two], 2)).toBe(true);
  });

  it('moves on with time', () => {
    const paid = { ...booking, status: 'accepted' as const, paid: true };
    expect(shownStatus(booking, '2027-03-02')).toBe('expired');
    expect(shownStatus(paid, '2027-03-04')).toBe('accepted');
    expect(shownStatus(paid, '2027-03-05')).toBe('completed');
  });

  describe('the time to pay', () => {
    const acceptedAt = new Date('2027-02-20T10:00:00Z');
    const unpaid = { ...booking, status: 'accepted' as const, acceptedAt, paid: false };

    it('waits for payment for a day after the sitter accepts', () => {
      expect(shownStatus(unpaid, '2027-02-20', new Date('2027-02-21T09:59:00Z'))).toBe(
        'awaiting_payment',
      );
      expect(payDeadline(unpaid)?.toISOString()).toBe('2027-02-21T10:00:00.000Z');
    });

    it('lapses once the day is over, and when the stay begins unpaid', () => {
      expect(shownStatus(unpaid, '2027-02-21', new Date('2027-02-21T10:01:00Z'))).toBe('expired');
      expect(lapsed(unpaid, '2027-03-02', new Date('2027-02-20T11:00:00Z'))).toBe(true);
      expect(
        lapsed({ ...unpaid, paid: true }, '2027-03-02', new Date('2027-03-01T00:00:00Z')),
      ).toBe(false);
    });

    it('never says a time after the first day of the stay, when it lapses, in winter and in summer', () => {
      const from = (day: string, accepted: string) =>
        payDeadline({
          ...unpaid,
          from: day,
          to: day,
          acceptedAt: new Date(accepted),
        })?.toISOString();
      // Accepted at 11:00 for that same day: until midnight in Madrid, not until 11:00 of the next day.
      expect(from('2027-02-20', '2027-02-20T10:00:00Z')).toBe('2027-02-20T22:59:59.000Z');
      expect(from('2027-07-20', '2027-07-20T09:00:00Z')).toBe('2027-07-20T21:59:59.000Z');
      // The day the clocks change, and the day before.
      expect(from('2027-03-28', '2027-03-28T10:00:00Z')).toBe('2027-03-28T21:59:59.000Z');
      expect(from('2027-03-27', '2027-03-27T10:00:00Z')).toBe('2027-03-27T22:59:59.000Z');
      expect(from('2027-02-21', '2027-02-20T10:00:00Z')).toBe('2027-02-21T10:00:00.000Z');
    });

    it('is never completed without having been paid', () => {
      expect(shownStatus(unpaid, '2027-03-10', new Date('2027-03-10T00:00:00Z'))).toBe('expired');
    });

    it('can still be cancelled while it waits for payment', () => {
      const at = new Date('2027-02-20T12:00:00Z');
      expect(choices(unpaid, 'owner', '2027-02-20', at)).toEqual(['cancelled']);
      expect(choices(unpaid, 'sitter', '2027-02-20', at)).toEqual(['cancelled']);
    });
  });

  it('lets each side do only its part', () => {
    expect(choices(booking, 'sitter', now)).toEqual(['accepted', 'declined']);
    expect(choices(booking, 'owner', now)).toEqual(['cancelled']);
    const accepted = { ...booking, status: 'accepted' as const };
    expect(choices(accepted, 'sitter', now)).toEqual(['cancelled']);
    expect(choices(accepted, 'owner', '2027-03-01')).toEqual([]);
    expect(choices({ ...booking, status: 'declined' }, 'owner', now)).toEqual([]);
  });
});
