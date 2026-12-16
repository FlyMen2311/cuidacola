import type { AdminRepliesResponse, AdminReviewsResponse } from '@cuidacola/api-client';

/** Puts the reported answers and the reported reviews in one list, so nothing waits behind the other. */
export function mergeQueues(replies: AdminRepliesResponse, reviews: AdminReviewsResponse) {
  return {
    /** The one waiting longest first. */
    open: [
      ...replies.open.map((one) => ({ kind: 'reply' as const, ...one })),
      ...reviews.open.map((one) => ({ kind: 'review' as const, ...one })),
    ].sort((a, b) => a.since.localeCompare(b.since)),
    /** What is hidden or withdrawn now, the latest first. */
    measured: [
      ...replies.hidden.map(({ hiddenAt, ...one }) => ({
        kind: 'reply' as const,
        ...one,
        at: hiddenAt,
      })),
      ...reviews.measured.map(({ measuredAt, ...one }) => ({
        kind: 'review' as const,
        ...one,
        at: measuredAt,
      })),
    ].sort((a, b) => b.at.localeCompare(a.at)),
  };
}

export type TextQueue = ReturnType<typeof mergeQueues>;
export type QueuedText = TextQueue['open'][number];
export type MeasuredText = TextQueue['measured'][number];
