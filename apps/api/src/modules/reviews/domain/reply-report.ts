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

/** How an answer stands when someone is about to decide. */
export interface ReplyState extends ReplyParties {
  hidden: boolean;
  /** The administrator who hid it last, if any did. */
  hiddenBy: string | null;
  openReports: number;
}

/**
 * Whether this administrator has to leave it to another one (FR-016): they wrote the answer or the
 * review it answers, or they are who hid it, and showing it again is up to someone else.
 */
export const hasConflict = (reply: ReplyState, adminId: string): boolean =>
  adminId === reply.authorId ||
  adminId === reply.reviewAuthorId ||
  (reply.hidden && adminId === reply.hiddenBy);

export type ReplyDecisionProblem = 'REASON_TOO_SHORT' | 'CONFLICT_OF_INTEREST' | 'ALREADY_DECIDED';

/**
 * Whether this administrator may take this decision now. Hiding and keeping answer the open reports,
 * so without any there is nothing to decide: someone else got there first.
 */
export function decisionProblem(
  reply: ReplyState,
  adminId: string,
  outcome: ReplyOutcome,
  reason: string,
): ReplyDecisionProblem | null {
  if (reason.trim().length < MIN_REASON) return 'REASON_TOO_SHORT';
  const decidable = outcome === 'restored' ? reply.hidden : !reply.hidden && reply.openReports > 0;
  if (!decidable) return 'ALREADY_DECIDED';
  return hasConflict(reply, adminId) ? 'CONFLICT_OF_INTEREST' : null;
}

/** What we promise: every report is decided within this time. */
export const DECISION_HOURS = 48;
export const isOverdue = (reportedAt: Date, now: Date): boolean =>
  now.getTime() - reportedAt.getTime() > DECISION_HOURS * 60 * 60 * 1000;

/** How long we keep the name and email of who reported without an account, once it is decided (FR-017). */
export const CONTACT_MONTHS = 6;
