/** Cents of each kind for one charge. */
export interface Amounts {
  held: number;
  payout: number;
  fee: number;
  refund: number;
}

/**
 * One charge of the gateway: what its payment says should have moved, and what the ledger wrote, with the
 * corrections already taken off the entries they correct. `expected` is null for a charge that went back without
 * a payment (paid twice, or too late).
 */
export interface Balance {
  bookingId: string;
  reference: string;
  expected: Amounts | null;
  written: Amounts;
}

/** Where the payments and the ledger are read from, side by side. */
export abstract class LedgerBalances {
  /** Every payment that moved money, and every charge in the ledger without one. */
  abstract all(): Promise<Balance[]>;
}
