import type { ReviewParties, ReviewReportReason } from '../domain/review-report.js';
import type { NewReport } from './take-report.js';

export type NewReviewReport = NewReport<ReviewReportReason> & { reviewId: string };

export abstract class ReviewReportRepository {
  /**
   * The review, if this person may read it: what is said about a sitter is public, and the rest only
   * for the two of the booking. `null` also while it waits for the other side or once withdrawn.
   */
  abstract readable(
    reviewId: string,
    viewerId: string | null,
  ): Promise<(ReviewParties & { authorEmail: string }) | null>;
  /** One per review and person, whatever arrives together. */
  abstract add(report: NewReviewReport): Promise<'ADDED' | 'ALREADY_REPORTED'>;
}
