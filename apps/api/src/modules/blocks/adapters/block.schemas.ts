import { z } from 'zod';

export const blockedResponse = z.object({
  blocked: z.array(z.object({ id: z.string(), name: z.string(), blockedAt: z.iso.datetime() })),
});
