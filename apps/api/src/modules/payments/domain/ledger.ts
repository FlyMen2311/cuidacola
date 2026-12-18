/**
 * The ledger of money (spec 022): every movement of a booking's money, written once and never changed.
 * This decides which entries each path of the money writes; the database keeps them.
 */

export const CURRENCY = 'EUR';

/** held from the owner; payout to the sitter; fee of Cuidacola; refund to the owner; correction of another entry. */
export type EntryKind = 'held' | 'payout' | 'fee' | 'refund' | 'correction';

/** Why the money moved: the rule or the decision behind it. */
export type EntryCause =
  | 'checkout'
  | 'due'
  | 'cancellation'
  | 'dispute'
  | 'duplicate'
  | 'late'
  | 'opening'
  | 'correction';

export interface Entry {
  bookingId: string;
  kind: EntryKind;
  /** Whole cents, always more than zero: a movement of nothing is not written. */
  amountCents: number;
  currency: typeof CURRENCY;
  /** The gateway's charge the movement belongs to. */
  reference: string;
  cause: EntryCause;
  /** The decision of a dispute that moved it. */
  decisionId: string | null;
}

/** A charge of the gateway, for one booking. */
export interface Charge {
  bookingId: string;
  reference: string;
  amountCents: number;
}

/** How held money was divided when it was settled: these three add up to what was held. */
export interface Settled {
  refundCents: number;
  feeCents: number;
  payoutCents: number;
}

const entry = (
  charge: Omit<Charge, 'amountCents'>,
  kind: EntryKind,
  amountCents: number,
  cause: EntryCause,
  decisionId: string | null = null,
): Entry => ({
  bookingId: charge.bookingId,
  kind,
  amountCents,
  currency: CURRENCY,
  reference: charge.reference,
  cause,
  decisionId,
});

/** The gateway confirmed that the owner paid: the money is held. */
export const heldEntries = (charge: Charge): Entry[] => [
  entry(charge, 'held', charge.amountCents, 'checkout'),
];

/**
 * Held money was settled: what went back to the owner, to the sitter and to Cuidacola, leaving out what is zero.
 * A dispute names its decision in each entry.
 */
export function settledEntries(
  charge: Omit<Charge, 'amountCents'>,
  settled: Settled,
  cause: 'due' | 'cancellation' | 'dispute',
  decisionId: string | null = null,
): Entry[] {
  const all: [EntryKind, number][] = [
    ['refund', settled.refundCents],
    ['payout', settled.payoutCents],
    ['fee', settled.feeCents],
  ];
  return all
    .filter(([, amount]) => amount > 0)
    .map(([kind, amount]) => entry(charge, kind, amount, cause, decisionId));
}

/**
 * A charge went back whole without the booking changing: the owner paid twice, or paid too late for dates that
 * were no longer free. It is written as held and refunded, so the ledger shows both movements.
 */
export const returnedEntries = (charge: Charge, cause: 'duplicate' | 'late'): Entry[] => [
  entry(charge, 'held', charge.amountCents, cause),
  entry(charge, 'refund', charge.amountCents, cause),
];
