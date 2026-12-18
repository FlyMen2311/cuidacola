import { describe, expect, it } from 'vitest';
import { LedgerBalances } from './ledger-balances.port.js';
import { type Balance, difference, LedgerCheck, shouldCheckAt } from './ledger-check.js';

const amounts = (held: number, payout = 0, fee = 0, refund = 0) => ({ held, payout, fee, refund });
const balance = (expected: Balance['expected'], written: Balance['written']): Balance => ({
  bookingId: 'b',
  reference: 'ch_1',
  expected,
  written,
});

class Balances extends LedgerBalances {
  constructor(private readonly found: Balance[]) {
    super();
  }
  async all() {
    return this.found;
  }
}

describe('ledger check', () => {
  it('finds nothing wrong when the entries say what the payment says', () => {
    expect(difference(balance(amounts(950), amounts(950)))).toBe(0);
    expect(difference(balance(amounts(950, 807, 143), amounts(950, 807, 143)))).toBe(0);
    expect(difference(balance(amounts(950, 404, 71, 475), amounts(950, 404, 71, 475)))).toBe(0);
  });

  it('counts every cent that is missing or too much, of each kind', () => {
    // A payment that wrote nothing at all.
    expect(difference(balance(amounts(950, 807, 143), amounts(0)))).toBe(1900);
    // The fee written twice over, the refund short.
    expect(difference(balance(amounts(950, 404, 71, 475), amounts(950, 404, 142, 470)))).toBe(76);
  });

  it('wants a charge given back without a payment to go back whole, and nothing else', () => {
    expect(difference(balance(null, amounts(950, 0, 0, 950)))).toBe(0);
    expect(difference(balance(null, amounts(950)))).toBe(950);
    expect(difference(balance(null, amounts(950, 10, 0, 950)))).toBe(10);
  });

  it('warns once for each booking that does not balance, with its id and the cents, and nothing else', async () => {
    const said: string[] = [];
    const log = {
      info: (line: string) => said.push(`info ${line}`),
      error: (line: string) => said.push(`error ${line}`),
    };
    const check = new LedgerCheck(
      new Balances([
        balance(amounts(950), amounts(950)),
        { ...balance(amounts(950, 807, 143), amounts(950)), bookingId: 'b2' },
        { ...balance(null, amounts(500)), bookingId: 'b3', reference: 'ch_3' },
      ]),
      log,
    );
    expect(await check.run()).toEqual({ checked: 3, mismatched: 2 });
    expect(said).toEqual([
      'error The ledger does not balance for booking b2 (charge ch_1): 950 cents off',
      'error The ledger does not balance for booking b3 (charge ch_3): 500 cents off',
      'info Ledger checked: 3 charges, 2 do not balance',
    ]);
  });

  it('runs once a day, at five in the morning in Madrid', () => {
    // 04:30 UTC in December is 05:30 in Madrid.
    expect(shouldCheckAt(new Date('2026-12-18T04:30:00Z'), null)).toBe(true);
    expect(shouldCheckAt(new Date('2026-12-18T04:30:00Z'), '2026-12-18')).toBe(false);
    expect(shouldCheckAt(new Date('2026-12-18T05:30:00Z'), null)).toBe(false);
    // In summer Madrid is two hours ahead: 03:10 UTC is 05:10.
    expect(shouldCheckAt(new Date('2026-07-01T03:10:00Z'), '2026-06-30')).toBe(true);
  });
});
