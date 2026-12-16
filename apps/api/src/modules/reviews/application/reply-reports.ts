import { type ReplyReportReason, type Reporter, reportProblem } from '../domain/reply-report.js';
import type { ReplyReportRepository } from './reply-report-repository.port.js';

export type ReplyReportRefusal =
  | 'NOT_FOUND'
  | 'OWN_REPLY'
  | 'DETAILS_REQUIRED'
  | 'ALREADY_REPORTED';

/** Reports about an answer to a review (spec 016, amendment A): anyone who can read it may make one. */
export class ReplyReports {
  constructor(private readonly repository: ReplyReportRepository) {}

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
}
