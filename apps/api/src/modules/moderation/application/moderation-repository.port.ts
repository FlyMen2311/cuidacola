import type { Booking, Role } from '../../bookings/domain/booking.js';
import type { Outcome } from '../domain/moderation.js';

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
  /** What was cancelled because of the suspension, with the day. */
  cancelled: Booking[];
}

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
  abstract lift(suspensionId: string): Promise<boolean>;
  abstract emailOf(userId: string): Promise<string | null>;
}
