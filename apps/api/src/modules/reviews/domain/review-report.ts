import { MIN_REASON, type Reporter } from '../../reports/domain/text-report.js';

/**
 * Why someone reports a review. Not agreeing with the stars is not here on purpose: it is no reason
 * to take a review away (spec 017, FR-003).
 */
export const REVIEW_REPORT_REASONS = [
  'offensive',
  'personal_data',
  'spam',
  'not_this_care',
  'fake_or_pressured',
  'other',
] as const;
export type ReviewReportReason = (typeof REVIEW_REPORT_REASONS)[number];

/** These say that something did not happen as written, so they have to say what. */
const NEED_DETAILS: readonly ReviewReportReason[] = ['not_this_care', 'fake_or_pressured', 'other'];

/**
 * Hiding the comment is for how it is said, and the stars still count. Withdrawing is for what is not
 * a real opinion of that care, and takes the stars away with it.
 */
export const REVIEW_OUTCOMES = ['kept', 'comment_hidden', 'withdrawn', 'restored'] as const;
export type ReviewOutcome = (typeof REVIEW_OUTCOMES)[number];

/** The only causes to withdraw a review, good or bad (FR-006, FR-007). */
export const WITHDRAWAL_CAUSES = ['not_this_care', 'fake', 'pressured'] as const;
export type WithdrawalCause = (typeof WITHDRAWAL_CAUSES)[number];

export interface ReviewParties {
  authorId: string;
  /** Whom it is about. */
  subjectId: string;
}

/** How a review stands when someone is about to decide. */
export interface ReviewState extends ReviewParties {
  hasComment: boolean;
  commentHidden: boolean;
  withdrawn: boolean;
  /** The administrators who took the measures in force now. */
  measuresBy: string[];
  openReports: number;
}

export interface ReviewVerdict {
  outcome: ReviewOutcome;
  reason: string;
  /** Only to withdraw it. */
  cause: WithdrawalCause | null;
}

/** Whether a report is well formed. Being able to read the review is checked before. */
export function reviewReportProblem(
  review: ReviewParties,
  reporter: Reporter,
  reason: ReviewReportReason,
  details: string | null,
): 'OWN_REVIEW' | 'DETAILS_REQUIRED' | null {
  if ('userId' in reporter && reporter.userId === review.authorId) return 'OWN_REVIEW';
  return NEED_DETAILS.includes(reason) && !details?.trim() ? 'DETAILS_REQUIRED' : null;
}

const isParty = (review: ReviewParties, adminId: string) =>
  adminId === review.authorId || adminId === review.subjectId;
/** A withdrawn review is out of sight: there is nothing left to answer, only to undo. */
const canAnswer = (review: ReviewState) => review.openReports > 0 && !review.withdrawn;
const canUndo = (review: ReviewState) => review.commentHidden || review.withdrawn;

export type ReviewDecisionProblem =
  | 'REASON_TOO_SHORT'
  | 'CAUSE_REQUIRED'
  | 'NO_COMMENT'
  | 'ALREADY_DECIDED'
  | 'CONFLICT_OF_INTEREST';

/** Whether this administrator may take this decision now (FR-006, FR-011). */
export function reviewDecisionProblem(
  review: ReviewState,
  adminId: string,
  { outcome, reason, cause }: ReviewVerdict,
): ReviewDecisionProblem | null {
  if (reason.trim().length < MIN_REASON) return 'REASON_TOO_SHORT';
  if (outcome === 'withdrawn' && !cause) return 'CAUSE_REQUIRED';
  if (isParty(review, adminId)) return 'CONFLICT_OF_INTEREST';
  if (outcome === 'restored') {
    if (!canUndo(review)) return 'ALREADY_DECIDED';
    return review.measuresBy.includes(adminId) ? 'CONFLICT_OF_INTEREST' : null;
  }
  if (!canAnswer(review)) return 'ALREADY_DECIDED';
  if (outcome !== 'comment_hidden') return null;
  if (!review.hasComment) return 'NO_COMMENT';
  return review.commentHidden ? 'ALREADY_DECIDED' : null;
}

/** What this administrator may decide now, to offer nothing that would be refused. */
export const reviewOptions = (review: ReviewState, adminId: string): ReviewOutcome[] =>
  REVIEW_OUTCOMES.filter((outcome) => {
    const complete = { outcome, reason: 'x'.repeat(MIN_REASON), cause: WITHDRAWAL_CAUSES[0] };
    return reviewDecisionProblem(review, adminId, complete) === null;
  });

/** Whether there is something to decide, only not for this administrator. */
export const isForAnother = (review: ReviewState, adminId: string): boolean =>
  (canAnswer(review) || canUndo(review)) && reviewOptions(review, adminId).length === 0;

/** Who took the measures in force, given every decision from the oldest: showing it again ends them all. */
export function measuresInForce(decisions: { decidedBy: string; outcome: ReviewOutcome }[]) {
  const since = decisions.findLastIndex((one) => one.outcome === 'restored') + 1;
  return decisions
    .slice(since)
    .filter((one) => one.outcome !== 'kept')
    .map((one) => one.decidedBy);
}
