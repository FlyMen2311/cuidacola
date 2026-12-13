import { z } from 'zod';
import { MAX_REPLY } from '../domain/reply.js';
import { MAX_COMMENT } from '../domain/review.js';

export const reviewBody = z.strictObject({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(MAX_COMMENT).nullable(),
});

export const replyBody = z.strictObject({ body: z.string().trim().min(1).max(MAX_REPLY) });

export const ratingResponse = z.object({ average: z.number(), count: z.number() });

const reply = z.object({ body: z.string(), writtenAt: z.string() });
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
