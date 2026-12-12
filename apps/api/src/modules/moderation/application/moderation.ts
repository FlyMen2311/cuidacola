import type { BookingNotifier } from '../../bookings/application/booking-notifier.port.js';
import { today } from '../../bookings/domain/dates.js';
import type { Mailer } from '../../identity/application/mailer.port.js';
import {
  APPEAL_DAYS,
  type AppealOutcome,
  type DecisionProblem,
  decisionProblem,
  isPriority,
  MIN_REASON,
  type Outcome,
  statementProblem,
} from '../domain/moderation.js';
import { appealDecidedMail, suspensionMail, warningMail } from './moderation-mails.js';
import type { ModerationRepository, Sanction } from './moderation-repository.port.js';

export type ModerationRefusal = DecisionProblem | 'NOT_FOUND' | 'ALREADY_DECIDED';
export type AppealRefusal =
  | 'NOT_FOUND'
  | 'STATEMENT_TOO_SHORT'
  | 'ALREADY_APPEALED'
  | 'CLOSED'
  | 'ALREADY_DECIDED'
  | 'CONFLICT_OF_INTEREST'
  | 'REASON_TOO_SHORT';

/** What administrators do with reports (spec 011): look at them, and decide with a written reason. */
export class Moderation {
  constructor(
    private readonly repository: ModerationRepository,
    private readonly mailer: Mailer,
    private readonly notifier: BookingNotifier,
    /** The address a suspended person asks for a review at, valid until `expires`. */
    private readonly appealUrl: (suspensionId: string, expires: Date) => string,
    private readonly log: (message: string) => void,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** The oldest first, but whoever several people have reported goes before the rest. */
  async queue() {
    const all = await this.repository.queue();
    const priority = all.filter((one) => isPriority(one.reporters));
    return [...priority, ...all.filter((one) => !isPriority(one.reporters))].map((one) => ({
      ...one,
      priority: isPriority(one.reporters),
    }));
  }

  file(reportId: string) {
    return this.repository.file(reportId);
  }

  async decide(
    adminId: string,
    reportId: string,
    sanction: Sanction & { outcome: Outcome },
  ): Promise<ModerationRefusal | null> {
    const problem = decisionProblem(sanction.outcome, sanction.reason, sanction.until, this.now());
    if (problem) return problem;
    const decided = await this.repository.decide(adminId, reportId, sanction, today());
    if (typeof decided === 'string') return decided;

    // The person sanctioned reads the reason; the one who reported is never named to them.
    const to = await this.repository.emailOf(decided.subjectId);
    if (to && sanction.outcome === 'warning') {
      this.send(warningMail(to, sanction.reason.trim()));
    }
    if (to && sanction.outcome === 'suspension') {
      const expires = new Date(this.now().getTime() + APPEAL_DAYS * 24 * 60 * 60 * 1000);
      const url = decided.suspensionId ? this.appealUrl(decided.suspensionId, expires) : '';
      this.send(suspensionMail(to, sanction.reason.trim(), sanction.until, url));
    }
    for (const cancelled of decided.cancelled) {
      const other =
        cancelled.ownerId === decided.subjectId ? cancelled.sitterId : cancelled.ownerId;
      this.notifier.notify(other, cancelled);
    }
    return null;
  }

  lift(suspensionId: string): Promise<boolean> {
    return this.repository.lift(suspensionId);
  }

  /** What the person sees through their link: the reason, and whether they may still ask. */
  appealView(suspensionId: string) {
    return this.repository.appealView(suspensionId);
  }

  async appeal(suspensionId: string, statement: string): Promise<AppealRefusal | null> {
    const problem = statementProblem(statement);
    if (problem) return problem;
    const added = await this.repository.addAppeal(suspensionId, statement);
    return added === 'ADDED' ? null : added;
  }

  appealQueue() {
    return this.repository.appealQueue();
  }

  appealFile(id: string, adminId: string) {
    return this.repository.appealFile(id, adminId);
  }

  async decideAppeal(
    adminId: string,
    id: string,
    outcome: AppealOutcome,
    reason: string,
  ): Promise<AppealRefusal | null> {
    if (reason.trim().length < MIN_REASON) return 'REASON_TOO_SHORT';
    const decided = await this.repository.decideAppeal(adminId, id, outcome, reason);
    if (typeof decided === 'string') return decided;
    if (decided.email) {
      this.send(appealDecidedMail(decided.email, outcome === 'lifted', reason.trim()));
    }
    return null;
  }

  private send(mail: Parameters<Mailer['send']>[0]) {
    this.mailer.send(mail).catch((error: Error) => this.log(`Mail not sent: ${error.message}`));
  }
}
