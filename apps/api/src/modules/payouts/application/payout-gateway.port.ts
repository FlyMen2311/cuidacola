import type { ProviderAccount } from '../domain/payout-status.js';

/** Whoever holds the sitters' accounts and pays them out. */
export abstract class PayoutGateway {
  /** True while there is no provider behind it: nobody needs an account then. */
  abstract readonly simulated: boolean;
  /** One account per person, even when called twice. Stripe requires the contact email. */
  abstract createAccount(userId: string, email: string): Promise<{ id: string }>;
  /** A page of the provider where the sitter gives identity and bank details. */
  abstract onboardingLink(
    accountId: string,
    urls: { returnUrl: string; refreshUrl: string },
  ): Promise<{ url: string }>;
  abstract account(accountId: string): Promise<ProviderAccount>;
  /** Closes the account for good. Safe to repeat: one that is already closed is not an error. */
  abstract closeAccount(accountId: string): Promise<void>;
}
