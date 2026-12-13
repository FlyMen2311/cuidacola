import { describe, expect, it } from 'vitest';
import type { SitterOffer } from '../../sitters/domain/sitter-offer.js';
import type { Booking } from './booking.js';
import { substituteFor, totalFor } from './substitute.js';

const offer: SitterOffer = {
  description: '',
  prices: { boarding: 2000, visits: null, walks: 950 },
  pets: ['dog'],
  dogSizes: ['medium'],
  maxPets: 2,
  weekdays: [1, 2, 3, 4, 5, 6, 7],
};
const toby = {
  id: '1',
  name: 'Toby',
  species: 'dog' as const,
  size: 'medium' as const,
  birthYear: null,
  notes: null,
};
// 2027-03-01 is a Monday; "today" is well before.
const now = '2027-02-20';
const cancelled: Booking = {
  id: 'c',
  ownerId: 'o',
  sitterId: 'gone',
  status: 'cancelled',
  service: 'boarding',
  from: '2027-03-01',
  to: '2027-03-04',
  pets: [toby],
  message: null,
  unitCents: 1800,
  totalCents: 1800 * 3,
};
const stayingAlready = (pets: number): Booking => ({
  ...cancelled,
  id: 'x',
  ownerId: 'other',
  sitterId: 'new',
  status: 'accepted',
  pets: Array.from({ length: pets }, (_, i) => ({ ...toby, id: String(i) })),
});

describe('totalFor', () => {
  it('is the unit price by the days and the animals, like a request', () => {
    expect(totalFor(cancelled, 1, offer)).toBe(2000 * 3);
    expect(totalFor(cancelled, 2, offer)).toBe(2000 * 3 * 2);
    expect(totalFor({ ...cancelled, service: 'walks', to: '2027-03-01' }, 1, offer)).toBe(950);
  });
});

describe('substituteFor', () => {
  it('offers the same stay with its price and how it differs from the cancelled one', () => {
    expect(substituteFor(cancelled, offer, [], now)).toEqual({
      totalCents: 6000,
      differenceCents: 6000 - 5400,
    });
  });
  it('shows a cheaper sitter as a negative difference', () => {
    const cheaper = { ...offer, prices: { ...offer.prices, boarding: 1500 } };
    expect(substituteFor(cancelled, cheaper, [], now)).toMatchObject({
      differenceCents: 4500 - 5400,
    });
  });
  it('needs the service, the days, the animal and the number of animals the request rules ask for', () => {
    expect(
      substituteFor(cancelled, { ...offer, prices: { ...offer.prices, boarding: null } }, [], now),
    ).toBeNull();
    expect(substituteFor(cancelled, { ...offer, weekdays: [1, 2] }, [], now)).toBeNull();
    expect(substituteFor(cancelled, { ...offer, dogSizes: ['small'] }, [], now)).toBeNull();
    expect(substituteFor(cancelled, { ...offer, maxPets: 0 }, [], now)).toBeNull();
  });
  it('needs room beside the animals already staying', () => {
    expect(substituteFor(cancelled, offer, [stayingAlready(1)], now)).not.toBeNull();
    expect(substituteFor(cancelled, offer, [stayingAlready(2)], now)).toBeNull();
  });
  it('does not offer stays that already started', () => {
    expect(substituteFor(cancelled, offer, [], '2027-03-02')).toBeNull();
  });
});
