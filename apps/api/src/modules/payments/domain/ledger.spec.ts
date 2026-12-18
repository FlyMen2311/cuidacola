import { describe, expect, it } from 'vitest';
import { heldEntries, returnedEntries, settledEntries } from './ledger.js';
import { divide, split } from './payment.js';

const charge = { bookingId: 'b', reference: 'ch_1', amountCents: 1001 };
const entry = (
  kind: string,
  amountCents: number,
  cause: string,
  decisionId: string | null = null,
) => ({
  bookingId: 'b',
  kind,
  amountCents,
  currency: 'EUR',
  reference: 'ch_1',
  cause,
  decisionId,
});
const total = (entries: { kind: string; amountCents: number }[]) =>
  entries.filter((one) => one.kind !== 'held').reduce((sum, one) => sum + one.amountCents, 0);

describe('ledger', () => {
  it('writes what the owner paid as held', () => {
    expect(heldEntries(charge)).toEqual([entry('held', 1001, 'checkout')]);
  });

  it('hands the money over as the payout and the fee, which add up to what was held', () => {
    const entries = settledEntries(charge, { refundCents: 0, ...split(1001) }, 'due');
    expect(entries).toEqual([entry('payout', 851, 'due'), entry('fee', 150, 'due')]);
    expect(total(entries)).toBe(1001);
  });

  it('writes nothing of zero: all of it going back is one refund', () => {
    const { status: _, ...settled } = divide(1001, 1001);
    expect(settledEntries(charge, settled, 'cancellation')).toEqual([
      entry('refund', 1001, 'cancellation'),
    ]);
  });

  it('names the decision of a dispute in each of its entries', () => {
    const { status: _, ...settled } = divide(1001, 400);
    expect(settledEntries(charge, settled, 'dispute', 'd1')).toEqual([
      entry('refund', 400, 'dispute', 'd1'),
      entry('payout', 511, 'dispute', 'd1'),
      entry('fee', 90, 'dispute', 'd1'),
    ]);
  });

  it('always adds up to what was held, whatever goes back and however the fee rounds', () => {
    for (const amount of [1, 7, 333, 1001, 1901, 99999]) {
      for (const refund of [0, 1, Math.floor(amount / 3), amount - 1, amount]) {
        const { status: _, ...settled } = divide(amount, refund);
        const entries = settledEntries(charge, settled, 'cancellation');
        expect(total(entries)).toBe(amount);
        for (const one of entries)
          expect(Number.isInteger(one.amountCents) && one.amountCents > 0).toBe(true);
      }
    }
  });

  it('writes a charge that went back whole as held and refunded, with why', () => {
    expect(returnedEntries(charge, 'duplicate')).toEqual([
      entry('held', 1001, 'duplicate'),
      entry('refund', 1001, 'duplicate'),
    ]);
    expect(returnedEntries(charge, 'late')).toEqual([
      entry('held', 1001, 'late'),
      entry('refund', 1001, 'late'),
    ]);
  });
});
