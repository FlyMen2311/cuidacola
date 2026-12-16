import type { Mail, Mailer } from '../../identity/application/mailer.port.js';
import {
  CONTACT_MONTHS,
  decisionProblem,
  hasConflict,
  isOverdue,
  type ReplyDecisionProblem,
  type ReplyReportReason,
  type Reporter,
  reportProblem,
} from '../domain/reply-report.js';
import {
  replyHiddenMail,
  replyRestoredMail,
  reportDecidedMail,
  reportReceivedMail,
} from './reply-report-mails.js';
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
    private readonly mailer: Mailer,
    private readonly log: (message: string) => void,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async file(
    reporter: Reporter & { email: string },
    replyId: string,
    said: { reason: ReplyReportReason; details: string | null },
  ): Promise<ReplyReportRefusal | null> {
    const account = 'userId' in reporter ? reporter.userId : null;
    const visitor = 'userId' in reporter ? null : reporter;
    const reply = await this.repository.readable(replyId, account);
    if (!reply) return 'NOT_FOUND';
    const problem = reportProblem(reply, reporter, said.reason, said.details);
    if (problem) return problem;
    const email = reporter.email.trim().toLowerCase();
    // The author without signing in, or someone using their address: an email would tell them that there
    // is a report, and a refusal whose address it is.
    if (visitor && email === reply.authorEmail.toLowerCase()) return null;
    const added = await this.repository.add({
      id: crypto.randomUUID(),
      replyId,
      reporterId: account,
      name: visitor?.name.trim() ?? null,
      email: visitor && email,
      reason: said.reason,
      details: said.details?.trim() || null,
    });
    if (added === 'ADDED') {
      this.send(reportReceivedMail(email));
      return null;
    }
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
    const decided = await this.repository.decide({ ...decision, reason }, (state) =>
      decisionProblem(state, adminId, outcome, reason),
    );
    if (typeof decided === 'string') return decided;
    const { author, reporters } = decided;
    // Nobody tells the author about reports that came to nothing (FR-015).
    if (outcome === 'hidden') this.send(replyHiddenMail(author.email, author.body, reason));
    if (outcome === 'restored') this.send(replyRestoredMail(author.email, author.body, reason));
    // Someone may have reported it with their account and without it: one email is enough.
    for (const [email, at] of new Map(reporters.map((one) => [one.email, one.reportedAt]))) {
      this.send(reportDecidedMail(email, outcome, at, reason));
    }
    return null;
  }

  /** Runs by itself now and then: nobody has to remember it. */
  forgetContacts(): Promise<void> {
    return this.repository.forgetContacts(CONTACT_MONTHS);
  }

  /** After saving and without waiting: what was decided stands even if the email does not go out. */
  private send(mail: Mail) {
    this.mailer.send(mail).catch((error: Error) => this.log(`Mail not sent: ${error.message}`));
  }
}
