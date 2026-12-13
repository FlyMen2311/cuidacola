import type Stripe from 'stripe';
import { PayoutGateway } from '../application/payout-gateway.port.js';
import type { ProviderAccount } from '../domain/payout-status.js';

/**
 * Express accounts with the recipient configuration, which is what separate charges and transfers
 * need. Stripe asks the sitter for identity and bank details on its own page, so we never see them.
 */
export class StripePayoutGateway extends PayoutGateway {
  readonly simulated = false;

  constructor(private readonly stripe: Stripe) {
    super();
  }

  async createAccount(userId: string, email: string) {
    const account = await this.stripe.v2.core.accounts.create(
      {
        // The only personal detail Stripe requires up front.
        contact_email: email,
        dashboard: 'express',
        identity: { country: 'ES' },
        defaults: {
          responsibilities: { fees_collector: 'application', losses_collector: 'application' },
        },
        configuration: {
          recipient: {
            capabilities: {
              stripe_balance: { stripe_transfers: { requested: true } },
            },
          },
        },
        metadata: { userId },
      },
      { idempotencyKey: `payout-account-${userId}` },
    );
    // One payout to the bank a week instead of one a day: each costs a fixed fee. Safe to repeat.
    await this.stripe.accounts.update(account.id, {
      settings: { payouts: { schedule: { interval: 'weekly', weekly_anchor: 'monday' } } },
    });
    return { id: account.id };
  }

  async onboardingLink(accountId: string, urls: { returnUrl: string; refreshUrl: string }) {
    const link = await this.stripe.v2.core.accountLinks.create({
      account: accountId,
      use_case: {
        type: 'account_onboarding',
        account_onboarding: {
          return_url: urls.returnUrl,
          refresh_url: urls.refreshUrl,
        },
      },
    });
    return { url: link.url };
  }

  async closeAccount(accountId: string): Promise<void> {
    try {
      await this.stripe.v2.core.accounts.close(accountId, {
        applied_configurations: ['recipient'],
      });
    } catch (error) {
      // Closing twice is fine; anything else (a balance still to pay out, say) is for the caller.
      if (!/closed/i.test((error as Error).message)) throw error;
    }
  }

  async account(accountId: string): Promise<ProviderAccount> {
    const account = await this.stripe.v2.core.accounts.retrieve(accountId, {
      include: ['configuration.recipient', 'requirements'],
    });
    const balance = account.configuration?.recipient?.capabilities?.stripe_balance;
    return {
      transfersActive: balance?.stripe_transfers?.status === 'active',
      payoutsEnabled: balance?.payouts?.status === 'active',
      missing: (account.requirements?.entries ?? [])
        .filter((entry) => entry.awaiting_action_from === 'user')
        .map((entry) => entry.description),
    };
  }
}
