import { describe, expect, it } from 'vitest';
import type { SitterOffer } from '../../sitters/domain/sitter-offer.js';
import { type Booking, choices, daysOf, hasRoom, requestProblem, shownStatus } from './booking.js';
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
    expect(shownStatus(booking, '2027-03-02')).toBe('expired');
    expect(shownStatus({ ...booking, status: 'accepted' }, '2027-03-04')).toBe('accepted');
    expect(shownStatus({ ...booking, status: 'accepted' }, '2027-03-05')).toBe('completed');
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
