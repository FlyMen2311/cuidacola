import type { BookingNotifier } from '../../bookings/application/booking-notifier.port.js';
import { today } from '../../bookings/domain/dates.js';
import type { Mailer } from '../../identity/application/mailer.port.js';
import {
  type DecisionProblem,
  decisionProblem,
  isPriority,
  type Outcome,
} from '../domain/moderation.js';
import { suspensionMail, warningMail } from './moderation-mails.js';
import type { ModerationRepository, Sanction } from './moderation-repository.port.js';

export type ModerationRefusal = DecisionProblem | 'NOT_FOUND' | 'ALREADY_DECIDED';

/** What administrators do with reports (spec 011): look at them, and decide with a written reason. */
export class Moderation {
  constructor(
    private readonly repository: ModerationRepository,
    private readonly mailer: Mailer,
    private readonly notifier: BookingNotifier,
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
      this.send(suspensionMail(to, sanction.reason.trim(), sanction.until));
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

  private send(mail: Parameters<Mailer['send']>[0]) {
    this.mailer.send(mail).catch((error: Error) => this.log(`Mail not sent: ${error.message}`));
  }
}
