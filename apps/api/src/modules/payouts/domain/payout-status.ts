/** What the payment provider says about a sitter's account. */
export interface ProviderAccount {
  transfersActive: boolean;
  payoutsEnabled: boolean;
  /** What the provider still needs from the sitter, in its own words. */
  missing: string[];
}

export type PayoutStatus = 'not_started' | 'pending' | 'active';

/** A sitter can be paid only when money can reach them and then leave for their bank. */
export const isActive = (account: ProviderAccount) =>
  account.transfersActive && account.payoutsEnabled;

export const statusOf = (account: ProviderAccount | null): PayoutStatus =>
  account === null ? 'not_started' : isActive(account) ? 'active' : 'pending';
