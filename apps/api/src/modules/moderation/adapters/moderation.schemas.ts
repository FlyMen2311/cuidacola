import { z } from 'zod';
import { APPEAL_OUTCOMES, OUTCOMES } from '../domain/moderation.js';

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

export const appealViewResponse = z.object({
  reason: z.string(),
  until: z.string().nullable(),
  /** What they already said, if they asked. */
  statement: z.string().nullable(),
  /** Nothing left to ask: the review is done or the suspension is over. */
  closed: z.boolean(),
});

export const appealBody = z.strictObject({ statement: z.string().max(2000) });

export const appealQueueResponse = z.object({
  appeals: z.array(
    z.object({
      id: z.string(),
      subjectName: z.string(),
      subjectCity: z.string(),
      createdAt: z.string(),
    }),
  ),
});

export const appealFileResponse = z.object({
  id: z.string(),
  status: z.string(),
  statement: z.string(),
  createdAt: z.string(),
  suspensionReason: z.string(),
  until: z.string().nullable(),
  /** The report that led to the suspension, to read it with all its context. */
  reportId: z.string(),
  /** The sitter whose reported profile led to it; then there is no report to read. */
  reportedProfileId: z.string().nullable(),
  subjectName: z.string(),
  /** The person looking made the suspension, so another one has to review it. */
  mine: z.boolean(),
  decision: z
    .object({
      outcome: z.enum(APPEAL_OUTCOMES),
      reason: z.string(),
      decidedAt: z.string(),
    })
    .nullable(),
});

export const liftBody = z.strictObject({ reason: z.string().max(2000) });

export const appealDecisionBody = z.strictObject({
  outcome: z.enum(APPEAL_OUTCOMES),
  reason: z.string().max(2000),
});
