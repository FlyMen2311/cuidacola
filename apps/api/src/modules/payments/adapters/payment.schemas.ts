import { z } from 'zod';

export const paymentResponse = z.object({
  /** True while no real money moves. */
  simulated: z.boolean(),
  /** `pending`: the owner is paying on the payment page and nothing is held yet. */
  status: z.enum(['unpaid', 'pending', 'held', 'released', 'refunded', 'partly_refunded']),
  amountCents: z.number(),
  /** What went back to the owner, once the booking was cancelled and settled. */
  refundCents: z.number(),
  feeCents: z.number(),
  payoutCents: z.number(),
  /** Held back by a dispute until an administrator decides it. */
  frozen: z.boolean(),
  canPay: z.boolean(),
  /** For the sitter: there is money held for them and they have not finished setting up where they are paid. */
  payoutBlocked: z.boolean(),
});

export const payBody = z.object({});

export const payResponse = z.object({
  /** The payment page to send the owner to; null when it was paid right away (the simulated gateway). */
  url: z.string().nullable(),
});

export const cancellationResponse = z.object({
  /** Whether this person may cancel it now. */
  canCancel: z.boolean(),
  /** Whether there is money held: without it, cancelling costs nothing and nothing is returned. */
  paid: z.boolean(),
  /** What goes back to the owner if it is cancelled now, by the policy of today. */
  refundCents: z.number(),
  /** What stays with the sitter, before the commission. */
  keptCents: z.number(),
  percent: z.number(),
  /** The last day this share holds; the next day it is less. Null when it cannot get worse. */
  holdsUntil: z.string().nullable(),
});
