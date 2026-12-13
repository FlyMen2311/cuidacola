export interface StoredPayoutAccount {
  stripeAccountId: string;
  active: boolean;
}

export abstract class PayoutRepository {
  abstract find(userId: string): Promise<StoredPayoutAccount | null>;
  /** Keeps the first account if there already is one. */
  abstract add(userId: string, stripeAccountId: string): Promise<void>;
  abstract setActive(userId: string, active: boolean): Promise<void>;
}
