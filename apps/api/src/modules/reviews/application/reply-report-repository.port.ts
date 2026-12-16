import type {
  ReplyOutcome,
  ReplyParties,
  ReplyReportReason,
  ReplyState,
} from '../domain/reply-report.js';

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

export interface ReportedReply {
  id: string;
  body: string;
  authorName: string;
  /** Its open reports, and when the oldest was made. */
  reports: number;
  since: Date;
}

export interface HiddenReply {
  id: string;
  body: string;
  authorName: string;
  hiddenAt: Date;
}

export interface ReplyFile {
  state: ReplyState;
  reply: { id: string; body: string; authorName: string; writtenAt: Date; hidden: boolean };
  review: { rating: number; comment: string | null; authorName: string };
  /** Never who made them: deciding does not need it. */
  reports: {
    reason: string;
    details: string | null;
    withAccount: boolean;
    open: boolean;
    createdAt: Date;
  }[];
  decisions: { outcome: ReplyOutcome; reason: string; decidedAt: Date; decidedBy: string }[];
}

export interface ReplyDecision {
  replyId: string;
  adminId: string;
  outcome: ReplyOutcome;
  reason: string;
}

/** Who has to know about a decision. */
export interface DecidedReply {
  author: { email: string; body: string };
  /** Whose report it answers; when it is shown again, everyone who ever reported it. */
  reporters: { email: string; reportedAt: Date }[];
}

export abstract class ReplyReportRepository {
  /** The answers with open reports, the one waiting longest first. */
  abstract queue(): Promise<ReportedReply[]>;
  /** The answers hidden now, the last one first. */
  abstract hidden(limit: number): Promise<HiddenReply[]>;
  abstract file(replyId: string): Promise<ReplyFile | null>;
  /**
   * Records a decision, hides or shows the answer and closes its open reports, all or nothing.
   * `check` sees how the answer stands with nobody else able to change it, and may refuse.
   */
  abstract decide<Problem extends string>(
    decision: ReplyDecision,
    check: (state: ReplyState) => Problem | null,
  ): Promise<DecidedReply | Problem | 'NOT_FOUND'>;
  /**
   * Who is behind an answer, only if this person can read it now: not hidden, its review already
   * shown, and public or of a booking of theirs. `viewerId` is empty without an account.
   */
  abstract readable(
    replyId: string,
    viewerId: string | null,
  ): Promise<(ReplyParties & { authorEmail: string }) | null>;
  /** Erases the name and email left without an account when what they were for ended that long ago. */
  abstract forgetContacts(months: number): Promise<void>;
  /** One per person and answer, whatever arrives together. */
  abstract add(report: NewReplyReport): Promise<'ADDED' | 'ALREADY_REPORTED'>;
}
