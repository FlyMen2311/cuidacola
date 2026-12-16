import type { Mail, Mailer } from '../../identity/application/mailer.port.js';
import { type Reporting, takeReport } from '../../reports/application/take-report.js';
import { isOverdue } from '../../reports/domain/text-report.js';
import {
  isForAnother,
  type ReviewDecisionProblem,
  type ReviewReportReason,
  reviewDecisionProblem,
  reviewOptions,
  reviewReportProblem,
} from '../domain/review-report.js';
import {
  commentHiddenMail,
  ratingChangedMail,
  reviewReportDecidedMail,
  reviewReportReceivedMail,
  reviewRestoredMail,
  reviewWithdrawnMail,
} from './review-report-mails.js';
import type { ReviewDecision, ReviewReportRepository } from './review-report-repository.port.js';

export type ReviewReportRefusal =
  | 'NOT_FOUND'
  | 'OWN_REVIEW'
  | 'DETAILS_REQUIRED'
  | 'ALREADY_REPORTED';

export type ReviewDecisionRefusal = 'NOT_FOUND' | ReviewDecisionProblem;

/** How many reviews with a measure the panel lists, to find one whose author asks for it back. */
const MEASURED_LISTED = 50;

/** Reports about a review (spec 017): anyone who can read it may make one, except its author. */
export class ReviewReports {
  constructor(
    private readonly repository: ReviewReportRepository,
    private readonly mailer: Mailer,
    private readonly log: (message: string) => void,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async file(
    reporter: Reporting,
    reviewId: string,
    said: { reason: ReviewReportReason; details: string | null },
  ): Promise<ReviewReportRefusal | null> {
    const account = 'userId' in reporter ? reporter.userId : null;
    const review = await this.repository.readable(reviewId, account);
    if (!review) return 'NOT_FOUND';
    const problem = reviewReportProblem(review, reporter, said.reason, said.details);
    if (problem) return problem;
    return takeReport(reporter, review.authorEmail, said, {
      save: (report) => this.repository.add({ ...report, reviewId }),
      confirm: (email) => this.send(reviewReportReceivedMail(email)),
    });
  }

  /** For administrators: what waits for a decision, and what has a measure now. */
  async queue() {
    const now = this.now();
    const open = await this.repository.queue();
    return {
      open: open.map((one) => ({ ...one, overdue: isOverdue(one.since, now) })),
      measured: await this.repository.measured(MEASURED_LISTED),
    };
  }

  async reviewFile(adminId: string, reviewId: string) {
    const found = await this.repository.file(reviewId);
    if (!found) return null;
    const { state, decisions, ...file } = found;
    return {
      ...file,
      decisions: decisions.map(({ decidedBy, ...one }) => ({
        ...one,
        byMe: decidedBy === adminId,
      })),
      options: reviewOptions(state, adminId),
      conflict: isForAnother(state, adminId),
    };
  }

  async decide(asked: ReviewDecision): Promise<ReviewDecisionRefusal | null> {
    const { adminId, outcome } = asked;
    const reason = asked.reason.trim();
    const cause = outcome === 'withdrawn' ? asked.cause : null;
    const decided = await this.repository.decide({ ...asked, reason, cause }, (state) =>
      reviewDecisionProblem(state, adminId, { outcome, reason, cause }),
    );
    if (typeof decided === 'string') return decided;
    const { review, authorEmail, subjectEmail, ratingChanged } = decided;
    // Nobody tells the author about reports that came to nothing (FR-012).
    if (outcome === 'comment_hidden') this.send(commentHiddenMail(authorEmail, review, reason));
    if (cause) this.send(reviewWithdrawnMail(authorEmail, review, cause, reason));
    if (outcome === 'restored') this.send(reviewRestoredMail(authorEmail, review, reason));
    // Someone may have reported it with their account and without it: one email is enough.
    const reporters = new Map(decided.reporters.map((one) => [one.email, one.reportedAt]));
    for (const [email, at] of reporters) {
      this.send(reviewReportDecidedMail(email, outcome, at, reason));
    }
    if (ratingChanged && !reporters.has(subjectEmail)) {
      this.send(
        ratingChangedMail(subjectEmail, review, outcome === 'restored' ? 'restored' : 'withdrawn'),
      );
    }
    return null;
  }

  /** After saving and without waiting: the report stands even if the email does not go out. */
  private send(mail: Mail) {
    this.mailer.send(mail).catch((error: Error) => this.log(`Mail not sent: ${error.message}`));
  }
}
