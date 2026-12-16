import { z } from 'zod';
import { MAX_REPLY } from '../domain/reply.js';
import { MAX_REPORT_DETAILS, REPLY_REPORT_REASONS } from '../domain/reply-report.js';
import { MAX_COMMENT } from '../domain/review.js';

export const reviewBody = z.strictObject({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(MAX_COMMENT).nullable(),
});

export const replyBody = z.strictObject({ body: z.string().trim().min(1).max(MAX_REPLY) });

export const replyReportBody = z.strictObject({
  reason: z.enum(REPLY_REPORT_REASONS),
  details: z.string().trim().max(MAX_REPORT_DETAILS).nullable().optional(),
  /** Needed only without a session; with one, they are not looked at. */
  name: z.string().trim().min(1).max(100).optional(),
  email: z.email().max(254).optional(),
});

export const ratingResponse = z.object({ average: z.number(), count: z.number() });

const reply = z.object({ id: z.string(), body: z.string(), writtenAt: z.string() });
const said = z.object({
  rating: z.number(),
  comment: z.string().nullable(),
  /** What the person reviewed answered, if the team has not hidden it. */
  reply: reply.nullable(),
  /** Whether the person asking may answer this one now (only what is about them). */
  canReply: z.boolean(),
});

export const bookingReviewResponse = z.object({
  canReview: z.boolean(),
  mine: said.nullable(),
  theirs: said.nullable(),
  /** How the other side of the booking is rated by everyone else. */
  about: ratingResponse.nullable(),
});

export const sitterReviewsResponse = z.object({
  rating: ratingResponse.nullable(),
  hasMore: z.boolean(),
  reviews: z.array(
    z.object({
      rating: z.number(),
      comment: z.string().nullable(),
      author: z.string(),
      writtenAt: z.string(),
      reply: reply.nullable(),
    }),
  ),
});
