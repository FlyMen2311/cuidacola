import { today } from '../../bookings/domain/dates.js';
import type { Mailer } from '../../identity/application/mailer.port.js';
import type { PhotoLibrary } from '../../media/application/photo-library.js';
import type { Moderation } from '../../moderation/application/moderation.js';
import { decisionProblem } from '../../moderation/domain/moderation.js';
import { type Reporting, takeReport } from '../../reports/application/take-report.js';
import { isOverdue } from '../../reports/domain/text-report.js';
import {
  isForAnother,
  type ProfileDecisionProblem,
  type ProfileReportReason,
  profileDecisionProblem,
  profileOptions,
  profileReportProblem,
} from '../domain/profile-report.js';
import { profileReportReceivedMail } from './profile-report-mails.js';
import type { ProfileDecision, ProfileReportRepository } from './profile-report-repository.port.js';

export type ProfileReportRefusal =
  | 'NOT_FOUND'
  | 'OWN_PROFILE'
  | 'DETAILS_REQUIRED'
  | 'ALREADY_REPORTED';

export type ProfileDecisionRefusal =
  | 'NOT_FOUND'
  | 'PROFILE_CHANGED'
  | 'BAD_DATE'
  | ProfileDecisionProblem;

/** How many profiles with a measure the panel lists, to see whether they were corrected. */
const MEASURED_LISTED = 50;

/** Reports of what the public profile of a sitter shows (spec 018). */
export class ProfileReports {
  constructor(
    private readonly repository: ProfileReportRepository,
    private readonly photos: PhotoLibrary,
    private readonly moderation: Pick<Moderation, 'tellSuspended'>,
    private readonly mailer: Mailer,
    private readonly log: (message: string) => void,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async file(
    reporter: Reporting,
    sitterId: string,
    said: { reason: ProfileReportReason; details: string | null },
  ): Promise<ProfileReportRefusal | null> {
    const found = await this.repository.shown(sitterId);
    if (!found) return 'NOT_FOUND';
    const problem = profileReportProblem(sitterId, reporter, said.reason, said.details);
    if (problem) return problem;
    const { email: sitterEmail, ...profile } = found;
    return takeReport(reporter, sitterEmail, said, {
      save: async (report) => {
        const added = await this.repository.add(report, profile);
        if (added === 'ADDED') await this.keepPhoto(sitterId, profile.photoKey);
        return added;
      },
      confirm: (email) => this.send(email),
    });
  }

  /** For administrators: what waits for a decision, and what has a measure, corrected or not. */
  async queue() {
    const now = this.now();
    const open = await this.repository.queue();
    return {
      open: open.map((one) => ({ ...one, overdue: isOverdue(one.since, now) })),
      measured: await this.repository.measured(MEASURED_LISTED),
    };
  }

  async profileFile(adminId: string, sitterId: string) {
    const found = await this.repository.file(sitterId, adminId);
    if (!found) return null;
    const { state, involved, decisions, ...file } = found;
    const admin = { id: adminId, involved };
    return {
      ...file,
      decisions: decisions.map(({ decidedBy, ...one }) => ({
        ...one,
        byMe: decidedBy === adminId,
      })),
      options: profileOptions(state, admin),
      conflict: isForAnother(state, admin),
    };
  }

  async copyPhoto(copyId: string): Promise<Uint8Array | null> {
    const key = await this.repository.copyPhoto(copyId);
    return key ? this.photos.readReported(key) : null;
  }

  async decide(asked: ProfileDecision): Promise<ProfileDecisionRefusal | null> {
    const { sitterId, adminId } = asked;
    const verdict = { outcomes: asked.outcomes, hide: asked.hide, reason: asked.reason.trim() };
    const sanction = verdict.outcomes.includes('suspended') ? 'suspension' : 'no_action';
    const badly = decisionProblem(sanction, verdict.reason, asked.until, this.now());
    if (badly) return badly;
    const photo = verdict.outcomes.includes('photo_removed')
      ? await this.repository.photoOf(sitterId)
      : null;
    const decided = await this.repository.decide(
      {
        ...asked,
        ...verdict,
        print: photo && (await this.photos.fingerprint(photo)),
        today: today(),
      },
      (state, involved) => profileDecisionProblem(state, { id: adminId, involved }, verdict),
    );
    if (typeof decided === 'string') return decided;
    // The team keeps a private one, to look again if the sitter asks for it.
    await this.keepPhoto(sitterId, decided.removedPhoto);
    await this.photos.discard(decided.removedPhoto);
    if (decided.suspended) {
      await this.moderation.tellSuspended(decided.suspended, verdict.reason, asked.until);
    }
    return null;
  }

  /** Worth less than the report: without it the team still has the words and what the profile shows now. */
  private async keepPhoto(sitterId: string, photoKey: string | null): Promise<void> {
    if (!photoKey) return;
    await this.photos
      .keepReported(photoKey)
      .catch((error: Error) =>
        this.log(`Photo of reported profile ${sitterId} not kept: ${error.message}`),
      );
  }

  private send(email: string): void {
    this.mailer
      .send(profileReportReceivedMail(email))
      .catch((error: Error) => this.log(`Report notice not sent: ${error.message}`));
  }
}
