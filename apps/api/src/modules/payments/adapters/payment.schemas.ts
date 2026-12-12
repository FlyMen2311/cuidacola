import { z } from 'zod';

export const paymentResponse = z.object({
  /** True while no real money moves. */
  simulated: z.boolean(),
  status: z.enum(['unpaid', 'held', 'released', 'refunded', 'partly_refunded']),
  amountCents: z.number(),
  /** What went back to the owner, once the booking was cancelled and settled. */
  refundCents: z.number(),
  feeCents: z.number(),
  payoutCents: z.number(),
  /** Held back by a dispute until an administrator decides it. */
  frozen: z.boolean(),
  canPay: z.boolean(),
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
