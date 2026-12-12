export const OUTCOMES = ['no_action', 'warning', 'suspension'] as const;
export type Outcome = (typeof OUTCOMES)[number];

/** Long enough to say what was seen and why; the person sanctioned reads it. */
export const MIN_REASON = 20;
export const MAX_SUSPENSION_DAYS = 365;
/** Reports from this many different people jump the queue. A person still decides, never a count. */
export const PRIORITY_REPORTERS = 3;

export type DecisionProblem = 'REASON_TOO_SHORT' | 'BAD_DATE';

const DAY = 24 * 60 * 60 * 1000;

/**
 * Whether a decision is well formed. A suspension may end on a date within a year, or have none
 * (until someone lifts it); the other outcomes have no date.
 */
export function decisionProblem(
  outcome: Outcome,
  reason: string,
  until: Date | null,
  now: Date,
): DecisionProblem | null {
  if (reason.trim().length < MIN_REASON) return 'REASON_TOO_SHORT';
  if (outcome !== 'suspension') return until ? 'BAD_DATE' : null;
  if (!until) return null;
  const ahead = until.getTime() - now.getTime();
  return ahead <= 0 || ahead > MAX_SUSPENSION_DAYS * DAY ? 'BAD_DATE' : null;
}

export const isPriority = (reporters: number) => reporters >= PRIORITY_REPORTERS;

/** How long a suspended person has to ask for a review. */
export const APPEAL_DAYS = 7;
export const APPEAL_OUTCOMES = ['upheld', 'lifted'] as const;
export type AppealOutcome = (typeof APPEAL_OUTCOMES)[number];
export const MIN_STATEMENT = 20;

export const statementProblem = (statement: string): 'STATEMENT_TOO_SHORT' | null =>
  statement.trim().length < MIN_STATEMENT ? 'STATEMENT_TOO_SHORT' : null;
