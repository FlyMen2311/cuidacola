import { z } from 'zod';

export const paymentResponse = z.object({
  /** True while no real money moves. */
  simulated: z.boolean(),
  status: z.enum(['unpaid', 'held', 'released', 'refunded']),
  amountCents: z.number(),
  feeCents: z.number(),
  payoutCents: z.number(),
  canPay: z.boolean(),
});
