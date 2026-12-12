import { describe, expect, it } from 'vitest';

import { refundFor } from './cancellation.js';

const booking = { from: '2027-03-20', totalCents: 10_000 };

describe('what the owner gets back', () => {
  it('everything with seven days or more to go', () => {
    expect(refundFor(booking, 'owner', '2027-03-13')).toMatchObject({
      refundCents: 10_000,
      keptCents: 0,
      percent: 100,
      holdsUntil: '2027-03-13',
    });
    expect(refundFor(booking, 'owner', '2027-01-01').percent).toBe(100);
  });

  it('half from the day after that, down to two days before', () => {
    // 6 days to go: the first day of the half.
    expect(refundFor(booking, 'owner', '2027-03-14')).toMatchObject({
      refundCents: 5_000,
      keptCents: 5_000,
      percent: 50,
      holdsUntil: '2027-03-18',
    });
    // 2 days to go: still half.
    expect(refundFor(booking, 'owner', '2027-03-18').percent).toBe(50);
  });

  it('nothing with less than two days to go, on the first day, or after it', () => {
    expect(refundFor(booking, 'owner', '2027-03-19')).toMatchObject({
      refundCents: 0,
      keptCents: 10_000,
      percent: 0,
      holdsUntil: null,
    });
    expect(refundFor(booking, 'owner', '2027-03-20').percent).toBe(0);
    expect(refundFor(booking, 'owner', '2027-03-25').percent).toBe(0);
  });

  it('counts whole days through the clock changes of Madrid', () => {
    // Spring forward is on the 28th of March 2027: a booking on the 4th of April is 7 days after.
    expect(refundFor({ from: '2027-04-04', totalCents: 100 }, 'owner', '2027-03-28').percent).toBe(
      100,
    );
    // Fall back is on the 31st of October: 7 days before the 7th of November.
    expect(refundFor({ from: '2027-11-07', totalCents: 100 }, 'owner', '2027-10-31').percent).toBe(
      100,
    );
    expect(refundFor({ from: '2027-11-07', totalCents: 100 }, 'owner', '2027-11-01').percent).toBe(
      50,
    );
  });

  it('never loses a cent when the half does not divide', () => {
    for (const total of [1, 5, 999, 1_001, 12_345]) {
      const half = refundFor({ from: '2027-03-20', totalCents: total }, 'owner', '2027-03-15');
      expect(half.refundCents + half.keptCents).toBe(total);
      expect(half.refundCents).toBe(Math.round(total / 2));
    }
  });
});

describe('what the owner gets back when the sitter cancels', () => {
  it('is everything, whatever the day', () => {
    for (const today of ['2027-01-01', '2027-03-19', '2027-03-20', '2027-03-30']) {
      expect(refundFor(booking, 'sitter', today)).toEqual({
        refundCents: 10_000,
        keptCents: 0,
        percent: 100,
        holdsUntil: null,
      });
    }
  });
});
