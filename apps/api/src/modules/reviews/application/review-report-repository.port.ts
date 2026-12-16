import type { NewReport } from '../../reports/application/take-report.js';
import type { Rating } from '../domain/review.js';
import type {
  ReviewOutcome,
  ReviewParties,
  ReviewReportReason,
  ReviewState,
  ReviewVerdict,
  WithdrawalCause,
} from '../domain/review-report.js';

export type NewReviewReport = NewReport<ReviewReportReason> & { reviewId: string };

/** A review as the team lists it: always with its comment, also when nobody else reads it. */
export interface ListedReview {
  id: string;
  rating: number;
  comment: string | null;
  commentHidden: boolean;
  withdrawn: boolean;
  authorName: string;
  subjectName: string;
}

export interface ReviewFile {
  state: ReviewState;
  review: ListedReview & { direction: string; writtenAt: Date };
  reply: { id: string; body: string; hidden: boolean } | null;
  /** What helps to know whether the care took place. */
  booking: {
    service: string;
    from: string;
    to: string;
    payment: string | null;
    dispute: { reason: string; status: string; byAuthor: boolean } | null;
  };
  /** The rating of the person it is about, counting this review and not counting it. */
  rating: { with: Rating | null; without: Rating | null };
  /** Who made them is not said, except when it is the person it is about. */
  reports: {
    reason: string;
    details: string | null;
    withAccount: boolean;
    bySubject: boolean;
    open: boolean;
    createdAt: Date;
  }[];
  /** The oldest first. */
  decisions: {
    outcome: ReviewOutcome;
    cause: WithdrawalCause | null;
    reason: string;
    decidedAt: Date;
    decidedBy: string;
  }[];
}

export type ReviewDecision = ReviewVerdict & { reviewId: string; adminId: string };

/** Whom to tell about a decision, and about what. */
export interface DecidedReview {
  review: { rating: number; comment: string | null; authorName: string; subjectName: string };
  authorEmail: string;
  subjectEmail: string;
  /** It starts or stops counting in the rating of the person it is about. */
  ratingChanged: boolean;
  /** Those whose report this answers or, when it is shown again, all who reported it. */
  reporters: { email: string; reportedAt: Date }[];
}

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
  /** Those with open reports that are still seen, the one waiting longest first. */
  abstract queue(): Promise<(ListedReview & { reports: number; since: Date })[]>;
  /** Those with a measure in force, the latest first. */
  abstract measured(limit: number): Promise<(ListedReview & { measuredAt: Date })[]>;
  abstract file(reviewId: string): Promise<ReviewFile | null>;
  /**
   * Saves a decision if `check` finds no problem, all at once: the record, what happens to the review
   * and the end of its open reports. Two at the same time go one after the other.
   */
  abstract decide<Problem extends string>(
    decision: ReviewDecision,
    check: (state: ReviewState) => Problem | null,
  ): Promise<Problem | 'NOT_FOUND' | DecidedReview>;
}
