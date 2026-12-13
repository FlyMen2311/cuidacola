import { z } from 'zod';

export const payoutResponse = z.object({
  /** True while payments are simulated: nobody has to set anything up. */
  simulated: z.boolean(),
  status: z.enum(['not_started', 'pending', 'active']),
  /** What the provider still needs, in its own words. For support, not for showing. */
  missing: z.array(z.string()),
});

export const onboardingResponse = z.object({ url: z.url() });
