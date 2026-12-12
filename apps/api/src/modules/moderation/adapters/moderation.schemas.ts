import { z } from 'zod';
import { OUTCOMES } from '../domain/moderation.js';

const role = z.enum(['owner', 'sitter']);

export const reportQueueResponse = z.object({
  reports: z.array(
    z.object({
      id: z.string(),
      reason: z.string(),
      createdAt: z.string(),
      subjectName: z.string(),
      subjectCity: z.string(),
      bookingFrom: z.string(),
      from: role,
      /** How many different people have reported the same person. */
      reporters: z.number(),
      priority: z.boolean(),
    }),
  ),
});

export const reportFileResponse = z.object({
  report: z.object({
    id: z.string(),
    reason: z.string(),
    details: z.string().nullable(),
    createdAt: z.string(),
    status: z.string(),
    from: role,
    about: role,
  }),
  booking: z.object({
    service: z.string(),
    from: z.string(),
    to: z.string(),
    status: z.string(),
    totalCents: z.number(),
    ownerName: z.string(),
    sitterName: z.string(),
  }),
  chat: z.array(z.object({ from: role, body: z.string(), sentAt: z.string() })),
  reporters: z.number(),
  decisions: z.array(
    z.object({
      byMe: z.boolean(),
      outcome: z.enum(OUTCOMES),
      reason: z.string(),
      suspendedUntil: z.string().nullable(),
      decidedAt: z.string(),
    }),
  ),
  suspension: z.object({ id: z.string(), until: z.string().nullable() }).nullable(),
});

export const sanctionBody = z.strictObject({
  outcome: z.enum(OUTCOMES),
  reason: z.string().max(2000),
  /** Only for a suspension; leave it out to suspend until it is lifted. */
  until: z.iso.datetime().nullable().optional(),
});
