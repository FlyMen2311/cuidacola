import type { ReplyParties, ReplyReportReason } from '../domain/reply-report.js';

export interface NewReplyReport {
  id: string;
  replyId: string;
  /** Empty when reported without an account; then there is a name and an email. */
  reporterId: string | null;
  name: string | null;
  email: string | null;
  reason: ReplyReportReason;
  details: string | null;
}

export abstract class ReplyReportRepository {
  /**
   * Who is behind an answer, only if this person can read it now: not hidden, its review already
   * shown, and public or of a booking of theirs. `viewerId` is empty without an account.
   */
  abstract readable(replyId: string, viewerId: string | null): Promise<ReplyParties | null>;
  /** One per person and answer, whatever arrives together. */
  abstract add(report: NewReplyReport): Promise<'ADDED' | 'ALREADY_REPORTED'>;
}
