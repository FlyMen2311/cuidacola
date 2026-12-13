import { describe, expect, it } from 'vitest';
import type { Booking, Status } from '../../bookings/domain/booking.js';
import { cancelledSplit, divide, due, payable, returnable, split } from './payment.js';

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

  it('is paid only when accepted and up to the first day of the stay', () => {
    expect(payable(booking('accepted'), '2027-03-09')).toBe(true);
    expect(payable(booking('accepted'), '2027-03-10')).toBe(true);
    expect(payable(booking('accepted'), '2027-03-11')).toBe(false);
    expect(payable(booking('requested'), '2027-03-01')).toBe(false);
    expect(payable(booking('cancelled'), '2027-03-01')).toBe(false);
  });

  it('is handed over after the care, and returned when cancelled', () => {
    expect(due(booking('accepted'), '2027-03-12')).toBe(false);
    // The two days after the last one are for complaining; the money moves on the third.
    expect(due(booking('accepted'), '2027-03-13')).toBe(false);
    expect(due(booking('accepted'), '2027-03-14')).toBe(false);
    expect(due(booking('accepted'), '2027-03-15')).toBe(true);
    expect(due(booking('cancelled'), '2027-03-13')).toBe(false);
    expect(returnable(booking('cancelled'))).toBe(true);
    expect(returnable(booking('accepted'))).toBe(false);
  });
});

describe('the money of a cancelled booking', () => {
  const cancelled = (refundCents?: number) =>
    ({
      ...booking('cancelled'),
      cancellation:
        refundCents === undefined ? null : { by: 'owner', on: '2027-03-10', refundCents },
    }) as Booking;

  it('goes back whole when everything is refunded', () => {
    expect(cancelledSplit(cancelled(1000), 1000)).toEqual({
      status: 'refunded',
      refundCents: 1000,
      feeCents: 0,
      payoutCents: 0,
    });
  });

  it('is shared, with the commission only on what stays', () => {
    expect(cancelledSplit(cancelled(500), 1000)).toEqual({
      status: 'partly_refunded',
      refundCents: 500,
      feeCents: 75,
      payoutCents: 425,
    });
  });

  it("is all the sitter's when nothing goes back", () => {
    expect(cancelledSplit(cancelled(0), 1000)).toEqual({
      status: 'released',
      refundCents: 0,
      feeCents: 150,
      payoutCents: 850,
    });
  });

  it('gives everything back when the cancellation is older than the policy', () => {
    expect(cancelledSplit(cancelled(), 1000).status).toBe('refunded');
  });

  it('never gives back more than was paid', () => {
    expect(cancelledSplit(cancelled(5000), 1000).refundCents).toBe(1000);
  });
});

describe('dividing held money', () => {
  it('gives the owner what is decided and the sitter the rest minus the commission', () => {
    expect(divide(1000, 0)).toMatchObject({ status: 'released', feeCents: 150, payoutCents: 850 });
    expect(divide(1000, 1000)).toMatchObject({ status: 'refunded', payoutCents: 0, feeCents: 0 });
    expect(divide(1000, 400)).toEqual({
      status: 'partly_refunded',
      refundCents: 400,
      feeCents: 90,
      payoutCents: 510,
    });
  });

  it('never loses a cent and never gives back more than was paid', () => {
    for (const refund of [0, 1, 333, 999, 1000]) {
      const one = divide(1001, refund);
      expect(one.refundCents + one.feeCents + one.payoutCents).toBe(1001);
    }
    expect(divide(1000, 5000).refundCents).toBe(1000);
    expect(divide(1000, -5).refundCents).toBe(0);
  });
});
