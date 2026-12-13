import { Injectable } from '@nestjs/common';
import { PayoutGateway } from '../application/payout-gateway.port.js';

/** Used while there are no Stripe keys: nobody gets paid, so nobody needs an account. */
@Injectable()
export class SimulatedPayoutGateway extends PayoutGateway {
  readonly simulated = true;

  createAccount(): never {
    throw new Error('Payout accounts need Stripe keys');
  }

  onboardingLink(): never {
    throw new Error('Payout accounts need Stripe keys');
  }

  account(): never {
    throw new Error('Payout accounts need Stripe keys');
  }

  async closeAccount(): Promise<void> {}
}
