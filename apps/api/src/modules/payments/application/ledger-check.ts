import { madridHour, today } from '../../bookings/domain/dates.js';
import type { Amounts, Balance, LedgerBalances } from './ledger-balances.port.js';

export type { Balance } from './ledger-balances.port.js';

const KINDS: (keyof Amounts)[] = ['held', 'payout', 'fee', 'refund'];

/**
 * How many cents the ledger is off for one charge: what is missing or too much, of each kind. A charge that went
 * back without a payment has to have gone back whole and moved nothing else.
 */
export function difference({ expected, written }: Balance): number {
  const wanted = expected ?? { held: written.held, payout: 0, fee: 0, refund: written.held };
  return KINDS.reduce((sum, kind) => sum + Math.abs(wanted[kind] - written[kind]), 0);
}

/** Once a day, at five in the morning in Madrid, after the photo sweep. `last` is the day it last ran. */
export const shouldCheckAt = (now: Date, last: string | null) =>
  madridHour(now) === 5 && today(now) !== last;

/**
 * Checks every day that each payment matches its entries in the ledger (spec 022, FR-009). It only reads and only
 * warns: what does not balance goes to the error log with the booking and the cents, nothing about the people.
 */
export class LedgerCheck {
  constructor(
    private readonly balances: LedgerBalances,
    private readonly log: { info: (message: string) => void; error: (message: string) => void },
  ) {}

  async run(): Promise<{ checked: number; mismatched: number }> {
    const all = await this.balances.all();
    let mismatched = 0;
    for (const one of all) {
      const off = difference(one);
      if (off === 0) continue;
      mismatched++;
      this.log.error(
        `The ledger does not balance for booking ${one.bookingId} (charge ${one.reference}): ${off} cents off`,
      );
    }
    this.log.info(`Ledger checked: ${all.length} charges, ${mismatched} do not balance`);
    return { checked: all.length, mismatched };
  }
}
