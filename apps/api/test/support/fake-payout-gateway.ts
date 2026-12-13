import { PayoutGateway } from '../../src/modules/payouts/application/payout-gateway.port.js';
import type { ProviderAccount } from '../../src/modules/payouts/domain/payout-status.js';

/** Stands in for Stripe in tests: no network, and the test decides when a sitter finishes. */
export class FakePayoutGateway extends PayoutGateway {
  readonly simulated = false;
  readonly accounts = new Map<string, ProviderAccount>();
  created = 0;

  async createAccount(userId: string, _email: string) {
    const id = `acct_fake_${userId}`;
    if (!this.accounts.has(id)) {
      this.created++;
      this.accounts.set(id, {
        transfersActive: false,
        payoutsEnabled: false,
        missing: ['external_account', 'individual.verification.document'],
      });
    }
    return { id };
  }

  async onboardingLink(accountId: string) {
    return { url: `https://connect.stripe.test/setup/${accountId}` };
  }

  async account(accountId: string) {
    const account = this.accounts.get(accountId);
    if (!account) throw new Error(`No such account: ${accountId}`);
    return account;
  }

  readonly closed: string[] = [];

  async closeAccount(accountId: string) {
    this.closed.push(accountId);
  }

  /** The sitter gave Stripe everything it asked for. */
  complete(accountId: string) {
    this.accounts.set(accountId, { transfersActive: true, payoutsEnabled: true, missing: [] });
  }
}
