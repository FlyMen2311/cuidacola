import type { Booking, Role } from '../../bookings/domain/booking.js';
import type { AppealOutcome, Outcome } from '../domain/moderation.js';

export interface QueuedReport {
  id: string;
  reason: string;
  createdAt: Date;
  subjectName: string;
  subjectCity: string;
  /** The day of the booking it is about, and who made it, to tell reports about one person apart. */
  bookingFrom: string;
  from: Role;
  /** How many different people have reported the same person, in any booking. */
  reporters: number;
}

export interface ReportFile {
  report: {
    id: string;
    reason: string;
    details: string | null;
    createdAt: Date;
    status: string;
    /** Who made it, and whom it is about. */
    from: Role;
    about: Role;
  };
  booking: {
    service: string;
    from: string;
    to: string;
    status: string;
    totalCents: number;
    ownerName: string;
    sitterName: string;
  };
  chat: { from: Role; body: string; sentAt: Date }[];
  /** How many different people have reported the same person. */
  reporters: number;
  decisions: {
    outcome: Outcome;
    reason: string;
    suspendedUntil: Date | null;
    decidedAt: Date;
    decidedBy: string;
  }[];
  /** An active suspension of the person reported, if there is one. */
  suspension: { id: string; until: Date | null } | null;
}

export interface Sanction {
  outcome: Outcome;
  reason: string;
  /** For a suspension: when it ends; empty until someone lifts it. */
  until: Date | null;
}

export interface Decided {
  subjectId: string;
  /** The suspension made, which the person is given a link to ask for a review of. */
  suspensionId: string | null;
  /** What was cancelled because of the suspension, with the day. */
  cancelled: Booking[];
}

export interface AppealView {
  /** What the person sees through their link. */
  reason: string;
  until: Date | null;
  statement: string | null;
  /** The review is done, or the suspension is over, so there is nothing left to ask. */
  closed: boolean;
}

export interface QueuedAppeal {
  id: string;
  subjectName: string;
  subjectCity: string;
  createdAt: Date;
}

export interface AppealFile {
  id: string;
  status: string;
  statement: string;
  createdAt: Date;
  suspensionReason: string;
  until: Date | null;
  reportId: string;
  /** The sitter whose reported profile led to it; then there is no report of a booking. */
  reportedProfileId: string | null;
  subjectName: string;
  /** Whether the person looking made the suspension, and so cannot review it. */
  mine: boolean;
  decision: { outcome: AppealOutcome; reason: string; decidedAt: Date } | null;
}

export type AppealDecided = { subjectId: string; email: string | null; outcome: AppealOutcome };

export abstract class ModerationRepository {
  /** Open reports, the oldest first. */
  abstract queue(): Promise<QueuedReport[]>;
  abstract file(reportId: string): Promise<ReportFile | null>;
  /**
   * Records the decision and, for a suspension, closes their sessions and cancels what they had
   * coming, giving the owner everything back. All or nothing.
   */
  abstract decide(
    adminId: string,
    reportId: string,
    sanction: Sanction,
    today: string,
  ): Promise<Decided | 'NOT_FOUND' | 'ALREADY_DECIDED'>;
  /**
   * Null when there is nothing to lift; if it is lifted, who did it and why is kept. The review that was pending is
   * closed with it. `email` is where to tell the person, null when their account is gone.
   */
  abstract lift(
    adminId: string,
    suspensionId: string,
    reason: string,
  ): Promise<{ email: string | null; reviewClosed: boolean } | null>;
  abstract appealView(suspensionId: string): Promise<AppealView | null>;
  abstract addAppeal(
    suspensionId: string,
    statement: string,
  ): Promise<'ADDED' | 'ALREADY_APPEALED' | 'CLOSED' | 'NOT_FOUND'>;
  /** The open appeals, the oldest first. */
  abstract appealQueue(): Promise<QueuedAppeal[]>;
  abstract appealFile(id: string, adminId: string): Promise<AppealFile | null>;
  /** Final: another administrator than the one who suspended, and only once. */
  abstract decideAppeal(
    adminId: string,
    id: string,
    outcome: AppealOutcome,
    reason: string,
  ): Promise<AppealDecided | 'NOT_FOUND' | 'ALREADY_DECIDED' | 'CONFLICT_OF_INTEREST'>;
  abstract emailOf(userId: string): Promise<string | null>;
}
