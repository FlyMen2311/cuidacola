import { Module } from '@nestjs/common';
import Stripe from 'stripe';
import { env } from '../../config/env.js';
import { IdentityModule } from '../identity/identity.module.js';
import { SitterRepository } from '../sitters/application/sitter-repository.port.js';
import { SittersModule } from '../sitters/sitters.module.js';
import { DrizzlePayoutRepository } from './adapters/drizzle-payout-repository.js';
import { PayoutsController } from './adapters/payouts.controller.js';
import { SimulatedPayoutGateway } from './adapters/simulated-payout-gateway.js';
import { StripePayoutGateway } from './adapters/stripe-payout-gateway.js';
import { PayoutAccountCloser } from './application/payout-account-closer.port.js';
import { PayoutGateway } from './application/payout-gateway.port.js';
import { PayoutReadiness } from './application/payout-readiness.port.js';
import { PayoutRepository } from './application/payout-repository.port.js';
import { Payouts } from './application/payouts.js';

@Module({
  imports: [IdentityModule, SittersModule],
  controllers: [PayoutsController],
  exports: [PayoutReadiness, PayoutAccountCloser, Payouts, PayoutGateway, PayoutRepository],
  providers: [
    { provide: PayoutRepository, useClass: DrizzlePayoutRepository },
    {
      provide: PayoutGateway,
      useFactory: () => {
        const key = env().STRIPE_SECRET_KEY;
        return key ? new StripePayoutGateway(new Stripe(key)) : new SimulatedPayoutGateway();
      },
    },
    {
      provide: Payouts,
      useFactory: (
        gateway: PayoutGateway,
        repository: PayoutRepository,
        sitters: SitterRepository,
      ) => {
        // The sitter comes back to the app through the web address, which can then open the app.
        const web = env().WEB_ORIGINS[0];
        return new Payouts(gateway, repository, sitters, {
          returnUrl: `${web}/account?payouts=return`,
          refreshUrl: `${web}/account?payouts=refresh`,
        });
      },
      inject: [PayoutGateway, PayoutRepository, SitterRepository],
    },
    { provide: PayoutReadiness, useExisting: Payouts },
    { provide: PayoutAccountCloser, useExisting: Payouts },
  ],
})
export class PayoutsModule {}
