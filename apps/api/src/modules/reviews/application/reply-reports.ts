import {
  decisionProblem,
  hasConflict,
  isOverdue,
  type ReplyDecisionProblem,
  type ReplyReportReason,
  type Reporter,
  reportProblem,
} from '../domain/reply-report.js';
import type { ReplyDecision, ReplyReportRepository } from './reply-report-repository.port.js';

export type ReplyReportRefusal =
  | 'NOT_FOUND'
  | 'OWN_REPLY'
  | 'DETAILS_REQUIRED'
  | 'ALREADY_REPORTED';

export type ReplyDecisionRefusal = 'NOT_FOUND' | ReplyDecisionProblem;

/** How many hidden answers the panel lists, to find one whose author asks for it back. */
const HIDDEN_LISTED = 50;

/** Reports about an answer to a review (spec 016, amendment A): anyone who can read it may make one. */
export class ReplyReports {
  constructor(
    private readonly repository: ReplyReportRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async file(
    reporter: Reporter,
    replyId: string,
    said: { reason: ReplyReportReason; details: string | null },
  ): Promise<ReplyReportRefusal | null> {
    const account = 'userId' in reporter ? reporter.userId : null;
    const visitor = 'userId' in reporter ? null : reporter;
    const reply = await this.repository.readable(replyId, account);
    if (!reply) return 'NOT_FOUND';
    const problem = reportProblem(reply, reporter, said.reason, said.details);
    if (problem) return problem;
    const added = await this.repository.add({
      id: crypto.randomUUID(),
      replyId,
      reporterId: account,
      name: visitor?.name.trim() ?? null,
      email: visitor?.email.trim().toLowerCase() ?? null,
      reason: said.reason,
      details: said.details?.trim() || null,
    });
    if (added === 'ADDED') return null;
    // Without an account it is answered like the first time: telling them apart would let the author try
    // emails until finding who reported them (FR-015).
    return account ? 'ALREADY_REPORTED' : null;
  }

  /** For administrators: what waits for a decision, and what is hidden now. */
  async queue() {
    const now = this.now();
    const open = await this.repository.queue();
    return {
      open: open.map((one) => ({ ...one, overdue: isOverdue(one.since, now) })),
      hidden: await this.repository.hidden(HIDDEN_LISTED),
    };
  }

  async replyFile(adminId: string, replyId: string) {
    const found = await this.repository.file(replyId);
    if (!found) return null;
    const { state, decisions, ...file } = found;
    return {
      ...file,
      decisions: decisions.map(({ decidedBy, ...one }) => ({
        ...one,
        byMe: decidedBy === adminId,
      })),
      conflict: hasConflict(state, adminId),
    };
  }

  async decide(decision: ReplyDecision): Promise<ReplyDecisionRefusal | null> {
    const { adminId, outcome } = decision;
    const reason = decision.reason.trim();
    return this.repository.decide({ ...decision, reason }, (state) =>
      decisionProblem(state, adminId, outcome, reason),
    );
  }
}
