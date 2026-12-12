import { z } from 'zod';
import { MAX_REASON, MAX_TEXT, MIN_REASON, MIN_TEXT, REASONS } from '../domain/dispute.js';

const text = z.string().trim().min(MIN_TEXT).max(MAX_TEXT);

export const openBody = z.strictObject({ reason: z.enum(REASONS), description: text });
export const responseBody = z.strictObject({ description: text });

export const OUTCOME_VALUES = ['release', 'refund', 'split'] as const;
const STATUS_VALUES = ['open', 'decided', 'review', 'resolved'] as const;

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
      status: z.enum(STATUS_VALUES),
      openedAt: z.string(),
      /** Until when the other side may answer. */
      respondBy: z.string(),
      response: z.string().nullable(),
    })
    .nullable(),
  /** Whether this person may ask for another person to look at the first decision again. */
  canRequestReview: z.boolean(),
  /** Until when a first decision can be reviewed; it is applied then if nobody asked. */
  reviewUntil: z.string().nullable(),
  /** What an administrator decided, once they have; the second decision is final. */
  decision: z
    .object({
      round: z.union([z.literal(1), z.literal(2)]),
      outcome: z.enum(OUTCOME_VALUES),
      /** What went back to the owner. */
      refundCents: z.number(),
      reason: z.string(),
      decidedAt: z.string(),
    })
    .nullable(),
});

const role = z.enum(['owner', 'sitter']);

export const decisionBody = z.strictObject({
  outcome: z.enum(OUTCOME_VALUES),
  /** Only for a split: what goes back to the owner, in cents. */
  refundCents: z.number().int().positive().optional(),
  reason: z.string().trim().min(MIN_REASON).max(MAX_REASON),
});

export const queueResponse = z.object({
  disputes: z.array(
    z.object({
      bookingId: z.string(),
      reason: z.enum(REASONS),
      openedBy: role,
      openedAt: z.string(),
      respondBy: z.string(),
      amountCents: z.number(),
      ownerName: z.string(),
      sitterName: z.string(),
      /** Waiting for a second person to decide again. */
      review: z.boolean(),
    }),
  ),
});

export const fileResponse = z.object({
  dispute: z.object({
    openedBy: role,
    reason: z.enum(REASONS),
    description: z.string(),
    status: z.enum(STATUS_VALUES),
    openedAt: z.string(),
    respondBy: z.string(),
    response: z.string().nullable(),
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
  payment: z
    .object({
      status: z.string(),
      amountCents: z.number(),
      refundCents: z.number(),
      payoutCents: z.number(),
    })
    .nullable(),
  chat: z.array(z.object({ from: role, body: z.string(), sentAt: z.string() })),
  reports: z.array(z.object({ from: role, reason: z.string(), details: z.string().nullable() })),
  decisions: z.array(
    z.object({
      round: z.union([z.literal(1), z.literal(2)]),
      /** Whether the person looking is the one who made this decision. */
      byMe: z.boolean(),
      outcome: z.enum(OUTCOME_VALUES),
      refundCents: z.number(),
      amountCents: z.number(),
      reason: z.string(),
      decidedAt: z.string(),
    }),
  ),
});
