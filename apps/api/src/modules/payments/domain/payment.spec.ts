import { describe, expect, it } from 'vitest';
import type { Booking, Status } from '../../bookings/domain/booking.js';
import { due, payable, returnable, split } from './payment.js';

const booking = (status: Status) => ({ status, from: '2027-03-10', to: '2027-03-12' }) as Booking;

describe('payment', () => {
  it('keeps the commission and gives the rest, to the cent', () => {
    expect(split(10000)).toEqual({ feeCents: 1500, payoutCents: 8500 });
    expect(split(1901)).toEqual({ feeCents: 285, payoutCents: 1616 });
    for (const total of [1, 7, 333, 1901, 99999]) {
      const { feeCents, payoutCents } = split(total);
      expect(feeCents + payoutCents).toBe(total);
    }
  });

  it('is paid only when accepted and before it starts', () => {
    expect(payable(booking('accepted'), '2027-03-09')).toBe(true);
    expect(payable(booking('accepted'), '2027-03-10')).toBe(false);
    expect(payable(booking('requested'), '2027-03-01')).toBe(false);
    expect(payable(booking('cancelled'), '2027-03-01')).toBe(false);
  });

  it('is handed over after the care, and returned when cancelled', () => {
    expect(due(booking('accepted'), '2027-03-12')).toBe(false);
    expect(due(booking('accepted'), '2027-03-13')).toBe(true);
    expect(due(booking('cancelled'), '2027-03-13')).toBe(false);
    expect(returnable(booking('cancelled'))).toBe(true);
    expect(returnable(booking('accepted'))).toBe(false);
  });
});
