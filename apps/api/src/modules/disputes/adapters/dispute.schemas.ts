import { z } from 'zod';
import { MAX_TEXT, MIN_TEXT, REASONS } from '../domain/dispute.js';

const text = z.string().trim().min(MIN_TEXT).max(MAX_TEXT);

export const openBody = z.strictObject({ reason: z.enum(REASONS), description: text });
export const responseBody = z.strictObject({ description: text });

export const disputeResponse = z.object({
  /** Whether this person may open one now. */
  canOpen: z.boolean(),
  /** Whether this person may give their version now. */
  canRespond: z.boolean(),
  dispute: z
    .object({
      byMe: z.boolean(),
      reason: z.enum(REASONS),
      description: z.string(),
      status: z.enum(['open', 'resolved']),
      openedAt: z.string(),
      /** Until when the other side may answer. */
      respondBy: z.string(),
      response: z.string().nullable(),
    })
    .nullable(),
});
