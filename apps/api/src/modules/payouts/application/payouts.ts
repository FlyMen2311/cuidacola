import type { SitterRepository } from '../../sitters/application/sitter-repository.port.js';
import { isActive, type PayoutStatus, statusOf } from '../domain/payout-status.js';
import { PayoutAccountCloser } from './payout-account-closer.port.js';
import type { PayoutGateway } from './payout-gateway.port.js';
import { PayoutReadiness } from './payout-readiness.port.js';
import type { PayoutRepository } from './payout-repository.port.js';

export type PayoutRefusal = 'PROFILE_REQUIRED' | 'NOT_NEEDED';

export interface PayoutState {
  /** True while payments are simulated: nobody has to set anything up. */
  simulated: boolean;
  status: PayoutStatus;
  missing: string[];
}

export class Payouts extends PayoutReadiness {
  constructor(
    private readonly gateway: PayoutGateway,
    private readonly repository: PayoutRepository,
    private readonly sitters: SitterRepository,
    private readonly urls: { returnUrl: string; refreshUrl: string },
  ) {
    super();
  }

  /** Where the sitter's account stands, asking the provider so it is never stale. */
  async state(userId: string): Promise<PayoutState> {
    if (this.gateway.simulated) return { simulated: true, status: 'not_started', missing: [] };
    const stored = await this.repository.find(userId);
    if (!stored) return { simulated: false, status: 'not_started', missing: [] };
    const account = await this.gateway.account(stored.stripeAccountId);
    if (isActive(account) !== stored.active) {
      await this.repository.setActive(userId, isActive(account));
    }
    return { simulated: false, status: statusOf(account), missing: account.missing };
  }

  async startOnboarding(userId: string, email: string): Promise<{ url: string } | PayoutRefusal> {
    if (this.gateway.simulated) return 'NOT_NEEDED';
    if (!(await this.sitters.find(userId))) return 'PROFILE_REQUIRED';
    const stored = await this.repository.find(userId);
    const id = stored?.stripeAccountId ?? (await this.createdAccount(userId, email));
    return this.gateway.onboardingLink(id, this.urls);
  }

  async ready(sitterId: string): Promise<boolean> {
    if (this.gateway.simulated) return true;
    const stored = await this.repository.find(sitterId);
    if (!stored) return false;
    if (stored.active) return true;
    // Just back from the provider: there is no need to wait for any notice.
    return (await this.state(sitterId)).status === 'active';
  }

  async close(userId: string): Promise<void> {
    const stored = await this.repository.find(userId);
    if (stored) await this.gateway.closeAccount(stored.stripeAccountId);
  }

  /** The account to pay into, only when the provider says it can receive transfers right now. */
  async accountFor(userId: string): Promise<string | null> {
    const stored = await this.repository.find(userId);
    if (!stored) return null;
    const active = isActive(await this.gateway.account(stored.stripeAccountId));
    if (active !== stored.active) await this.repository.setActive(userId, active);
    return active ? stored.stripeAccountId : null;
  }

  private async createdAccount(userId: string, email: string): Promise<string> {
    const { id } = await this.gateway.createAccount(userId, email);
    await this.repository.add(userId, id);
    // If two requests raced, the first account is the one that was kept.
    return (await this.repository.find(userId))?.stripeAccountId ?? id;
  }
}
