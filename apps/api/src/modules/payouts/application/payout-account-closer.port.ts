/** Closes a sitter's account at the payment provider when they delete theirs (spec 008b, FR-006). */
export abstract class PayoutAccountCloser {
  /** Does nothing for someone who never set one up. Safe to repeat. Throws when the provider refuses. */
  abstract close(userId: string): Promise<void>;
}
