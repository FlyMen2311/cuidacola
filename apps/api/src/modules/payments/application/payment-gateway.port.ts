/** The payout cannot be made yet because the sitter has not finished setting up where they are paid. */
export class PayoutNotReadyError extends Error {
  constructor() {
    super('PAYOUT_NOT_READY');
  }
}

export interface Collection {
  bookingId: string;
  sitterId: string;
  amountCents: number;
  /** Where the owner comes back to after paying or giving up. */
  returnUrl: string;
  /** The checkout of an earlier try, which can still be open. */
  previous?: string;
  description: string;
}

/**
 * `paid`: the money is already held (the simulated gateway). `redirect`: the owner pays on `url`, and the
 * gateway says so later; until then nothing is held.
 */
export type Outcome =
  | { kind: 'paid'; reference: string }
  | { kind: 'redirect'; reference: string; url: string };

/** Whoever really moves the money. Calls with the same booking are safe to repeat. */
export abstract class PaymentGateway {
  /** True while no real money moves. */
  abstract readonly simulated: boolean;
  /** Starts collecting from the owner; reuses the open checkout of an earlier try instead of asking twice. */
  abstract collect(collection: Collection): Promise<Outcome>;
  /** Pays the sitter, or throws `PayoutNotReadyError`. What was already paid for this charge is not paid again. */
  abstract release(reference: string, payoutCents: number): Promise<void>;
  /** Gives back part of what was held, or all of it. What was already given back is not given again. */
  abstract refund(reference: string, amountCents: number): Promise<void>;
  /** What the gateway says happened, if it really signed it (throws otherwise); null when it is not about a payment. */
  abstract notice(rawBody: Buffer, signature: string): GatewayNotice | null;
}

/** What the gateway tells us about a payment, after checking it really came from there. */
export type GatewayNotice =
  | { kind: 'paid'; bookingId: string; reference: string; amountCents: number }
  | { kind: 'abandoned'; bookingId: string; checkout: string };
