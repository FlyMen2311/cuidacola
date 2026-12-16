import { z } from 'zod';
import { MAX_REPLY } from '../domain/reply.js';
import {
  MAX_REPORT_DETAILS,
  REPLY_OUTCOMES,
  REPLY_REPORT_REASONS,
} from '../domain/reply-report.js';
import { MAX_COMMENT } from '../domain/review.js';
import { REVIEW_REPORT_REASONS } from '../domain/review-report.js';

export const reviewBody = z.strictObject({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(MAX_COMMENT).nullable(),
});

export const replyBody = z.strictObject({ body: z.string().trim().min(1).max(MAX_REPLY) });

const reportedBy = {
  details: z.string().trim().max(MAX_REPORT_DETAILS).nullable().optional(),
  /** Needed only without a session; with one, they are not looked at. */
  name: z.string().trim().min(1).max(100).optional(),
  email: z.email().max(254).optional(),
};

export const replyReportBody = z.strictObject({
  reason: z.enum(REPLY_REPORT_REASONS),
  ...reportedBy,
});

export const reviewReportBody = z.strictObject({
  reason: z.enum(REVIEW_REPORT_REASONS),
  ...reportedBy,
});

const listedReply = { id: z.string(), body: z.string(), authorName: z.string() };

export const replyQueueResponse = z.object({
  open: z.array(
    z.object({
      ...listedReply,
      reports: z.number(),
      /** When the oldest open report was made, and whether it has waited longer than we promise. */
      since: z.string(),
      overdue: z.boolean(),
    }),
  ),
  hidden: z.array(z.object({ ...listedReply, hiddenAt: z.string() })),
});

export const replyFileResponse = z.object({
  reply: z.object({ ...listedReply, writtenAt: z.string(), hidden: z.boolean() }),
  review: z.object({
    rating: z.number(),
    comment: z.string().nullable(),
    authorName: z.string(),
  }),
  reports: z.array(
    z.object({
      reason: z.string(),
      details: z.string().nullable(),
      withAccount: z.boolean(),
      open: z.boolean(),
      createdAt: z.string(),
    }),
  ),
  decisions: z.array(
    z.object({
      outcome: z.enum(REPLY_OUTCOMES),
      reason: z.string(),
      decidedAt: z.string(),
      byMe: z.boolean(),
    }),
  ),
  /** The person looking is part of it, or hid it, so another administrator has to decide. */
  conflict: z.boolean(),
});

export const replyDecisionBody = z.strictObject({
  outcome: z.enum(REPLY_OUTCOMES),
  reason: z.string().max(2000),
});

export const ratingResponse = z.object({ average: z.number(), count: z.number() });

const reply = z.object({ id: z.string(), body: z.string(), writtenAt: z.string() });
const shown = {
  id: z.string(),
  rating: z.number(),
  /** Not there if the team hid it, except for whoever wrote it. */
  comment: z.string().nullable(),
  commentHidden: z.boolean(),
};
const said = z.object({
  ...shown,
  /** What the person reviewed answered, if the team has not hidden it. */
  reply: reply.nullable(),
  /** Whether the person asking may answer this one now (only what is about them). */
  canReply: z.boolean(),
});

export const bookingReviewResponse = z.object({
  canReview: z.boolean(),
  /** Whoever wrote it still sees it when the team withdrew it; nobody else does. */
  mine: said.extend({ withdrawn: z.boolean() }).nullable(),
  theirs: said.nullable(),
  /** The person asking wrote theirs and may not read yet whether the other side did. */
  waiting: z.boolean(),
  /** How the other side of the booking is rated by everyone else. */
  about: ratingResponse.nullable(),
});

export const sitterReviewsResponse = z.object({
  rating: ratingResponse.nullable(),
  hasMore: z.boolean(),
  reviews: z.array(
    z.object({
      ...shown,
      author: z.string(),
      writtenAt: z.string(),
      reply: reply.nullable(),
    }),
  ),
});
