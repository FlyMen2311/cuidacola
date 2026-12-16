/** Why someone reports an answer to a review: it is about a published text, not about a person. */
export const REPLY_REPORT_REASONS = ['offensive', 'personal_data', 'spam', 'other'] as const;
export type ReplyReportReason = (typeof REPLY_REPORT_REASONS)[number];
export const MAX_REPORT_DETAILS = 1000;

export const REPLY_OUTCOMES = ['hidden', 'kept', 'restored'] as const;
export type ReplyOutcome = (typeof REPLY_OUTCOMES)[number];
/** Long enough to say what was seen and why; the author and whoever reported it read it. */
export const MIN_REASON = 20;

/** Who reports: someone with an account, or anyone else by name and email (spec 016, FR-010). */
export type Reporter = { userId: string } | { name: string; email: string };

export interface ReplyParties {
  authorId: string;
  /** Who wrote the review it answers. */
  reviewAuthorId: string;
}

/** Whether a report is well formed. Being able to read the answer is checked before. */
export function reportProblem(
  reply: ReplyParties,
  reporter: Reporter,
  reason: ReplyReportReason,
  details: string | null,
): 'OWN_REPLY' | 'DETAILS_REQUIRED' | null {
  if ('userId' in reporter && reporter.userId === reply.authorId) return 'OWN_REPLY';
  if (reason === 'other' && !details?.trim()) return 'DETAILS_REQUIRED';
  return null;
}

export type ReplyDecisionProblem = 'REASON_TOO_SHORT' | 'CONFLICT_OF_INTEREST' | 'ALREADY_DECIDED';

/**
 * Whether this administrator may take this decision (FR-014, FR-016): with a written reason, never on
 * what they are part of, and showing an answer again is up to another one than who hid it.
 */
export function decisionProblem(
  reply: ReplyParties & { hidden: boolean; hiddenBy: string | null },
  adminId: string,
  outcome: ReplyOutcome,
  reason: string,
): ReplyDecisionProblem | null {
  if (reason.trim().length < MIN_REASON) return 'REASON_TOO_SHORT';
  if (adminId === reply.authorId || adminId === reply.reviewAuthorId) return 'CONFLICT_OF_INTEREST';
  if (reply.hidden !== (outcome === 'restored')) return 'ALREADY_DECIDED';
  return outcome === 'restored' && adminId === reply.hiddenBy ? 'CONFLICT_OF_INTEREST' : null;
}
