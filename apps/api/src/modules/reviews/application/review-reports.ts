import type { Mail, Mailer } from '../../identity/application/mailer.port.js';
import { type ReviewReportReason, reviewReportProblem } from '../domain/review-report.js';
import { reviewReportReceivedMail } from './review-report-mails.js';
import type { ReviewReportRepository } from './review-report-repository.port.js';
import { type Reporting, takeReport } from './take-report.js';

export type ReviewReportRefusal =
  | 'NOT_FOUND'
  | 'OWN_REVIEW'
  | 'DETAILS_REQUIRED'
  | 'ALREADY_REPORTED';

/** Reports about a review (spec 017): anyone who can read it may make one, except its author. */
export class ReviewReports {
  constructor(
    private readonly repository: ReviewReportRepository,
    private readonly mailer: Mailer,
    private readonly log: (message: string) => void,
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

  /** After saving and without waiting: the report stands even if the email does not go out. */
  private send(mail: Mail) {
    this.mailer.send(mail).catch((error: Error) => this.log(`Mail not sent: ${error.message}`));
  }
}
