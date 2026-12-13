import { Inject, Injectable } from '@nestjs/common';
import type Stripe from 'stripe';
import { env } from '../../../config/env.js';
import type { Payouts } from '../../payouts/application/payouts.js';
import {
  type Collection,
  type GatewayNotice,
  PaymentGateway,
  PayoutNotReadyError,
} from '../application/payment-gateway.port.js';
import { STRIPE } from './stripe-client.js';

const CURRENCY = 'eur';
/** Stripe's minimum for a Checkout Session; a short window keeps "paying" from lingering. */
const CHECKOUT_MINUTES = 30;

/**
 * Charges the owner on the platform account and pays the sitter with a transfer once the care is over
 * ("separate charges and transfers"). Every call looks at what Stripe already did for the booking first,
 * so repeating it after a failure never pays or refunds twice, even after Stripe forgets its idempotency keys.
 */
@Injectable()
export class StripePaymentGateway extends PaymentGateway {
  readonly simulated = false;

  constructor(
    @Inject(STRIPE) private readonly stripe: Stripe,
    private readonly payouts: Payouts,
  ) {
    super();
  }

  async collect(collection: Collection) {
    if (collection.previous) {
      const earlier = await this.stripe.checkout.sessions.retrieve(collection.previous);
      if (earlier.status === 'open' && earlier.url) {
        return { kind: 'redirect' as const, reference: earlier.id, url: earlier.url };
      }
    }
    const { bookingId, sitterId, amountCents, returnUrl, description } = collection;
    const joiner = returnUrl.includes('?') ? '&' : '?';
    const session = await this.stripe.checkout.sessions.create(
      {
        mode: 'payment',
        // Cards only: the other methods confirm days later, and the money must be held from the notice.
        allowed_payment_method_types: ['card'],
        client_reference_id: bookingId,
        metadata: { bookingId },
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: CURRENCY,
              unit_amount: amountCents,
              product_data: { name: description },
            },
          },
        ],
        payment_intent_data: { transfer_group: bookingId, metadata: { bookingId, sitterId } },
        success_url: `${returnUrl}${joiner}paid=1`,
        cancel_url: returnUrl,
        expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_MINUTES * 60,
      },
      // Two taps within the same minute are one checkout.
      { idempotencyKey: `checkout-${bookingId}-${Math.floor(Date.now() / 60_000)}` },
    );
    if (!session.url) throw new Error('Stripe returned a checkout without an address');
    return { kind: 'redirect' as const, reference: session.id, url: session.url };
  }

  async release(reference: string, payoutCents: number) {
    const intent = await this.stripe.paymentIntents.retrieve(reference);
    const { bookingId, sitterId } = intent.metadata;
    if (!bookingId || !sitterId) throw new Error(`Payment ${reference} has no booking`);
    const destination = await this.payouts.accountFor(sitterId);
    if (!destination) throw new PayoutNotReadyError();
    const paid = await this.transferred(bookingId);
    const remaining = payoutCents - paid;
    if (remaining <= 0) return;
    const charge =
      typeof intent.latest_charge === 'string' ? intent.latest_charge : intent.latest_charge?.id;
    await this.stripe.transfers.create(
      {
        amount: remaining,
        currency: CURRENCY,
        destination,
        transfer_group: bookingId,
        source_transaction: charge,
      },
      { idempotencyKey: `payout-${bookingId}-${paid}-${remaining}` },
    );
  }

  async refund(reference: string, amountCents: number) {
    let refunded = 0;
    for await (const one of this.stripe.refunds.list({ payment_intent: reference, limit: 100 })) {
      if (one.status !== 'failed' && one.status !== 'canceled') refunded += one.amount;
    }
    const remaining = amountCents - refunded;
    if (remaining <= 0) return;
    await this.stripe.refunds.create(
      { payment_intent: reference, amount: remaining },
      { idempotencyKey: `refund-${reference}-${refunded}-${remaining}` },
    );
  }

  /** What Stripe says about a payment, only if it really signed it; throws otherwise. */
  override notice(rawBody: Buffer, signature: string): GatewayNotice | null {
    const secret = env().STRIPE_WEBHOOK_SECRET;
    if (!secret) throw new Error('STRIPE_WEBHOOK_SECRET is not set');
    const event = this.stripe.webhooks.constructEvent(rawBody, signature, secret);
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        const session = event.data.object;
        const bookingId = session.metadata?.bookingId;
        const intent =
          typeof session.payment_intent === 'string'
            ? session.payment_intent
            : session.payment_intent?.id;
        // A payment that is still on its way (a bank transfer) is confirmed by the later event.
        if (session.payment_status !== 'paid' || !bookingId || !intent) return null;
        return {
          kind: 'paid',
          bookingId,
          reference: intent,
          amountCents: session.amount_total ?? 0,
        };
      }
      case 'checkout.session.expired':
      case 'checkout.session.async_payment_failed': {
        const session = event.data.object;
        const bookingId = session.metadata?.bookingId;
        return bookingId ? { kind: 'abandoned', bookingId, checkout: session.id } : null;
      }
      default:
        return null;
    }
  }

  private async transferred(bookingId: string) {
    let total = 0;
    for await (const one of this.stripe.transfers.list({ transfer_group: bookingId, limit: 100 })) {
      total += one.amount - one.amount_reversed;
    }
    return total;
  }
}
