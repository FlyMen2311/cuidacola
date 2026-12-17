import { today } from '../../bookings/domain/dates.js';
import type { Mail, Mailer } from '../../identity/application/mailer.port.js';
import type { PhotoLibrary } from '../../media/application/photo-library.js';
import { galleryFiles, reportedKey } from '../../media/domain/photo.js';
import type { Moderation } from '../../moderation/application/moderation.js';
import { decisionProblem } from '../../moderation/domain/moderation.js';
import { type Reporting, takeReport } from '../../reports/application/take-report.js';
import { CONTACT_MONTHS, isOverdue } from '../../reports/domain/text-report.js';
import {
  isForAnother,
  type ProfileDecisionProblem,
  type ProfileReportReason,
  type ProfileVerdict,
  profileDecisionProblem,
  profileOptions,
  profileReportProblem,
} from '../domain/profile-report.js';
import {
  profileMeasureMail,
  profileReportDecidedMail,
  profileReportReceivedMail,
  profileRestoredMail,
} from './profile-report-mails.js';
import type {
  ProfileDecided,
  ProfileDecision,
  ProfileReportRepository,
} from './profile-report-repository.port.js';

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
    /** Where a sitter changes their profile, their offer and their photo. */
    private readonly editUrl: string,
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
        if (added === 'ADDED') {
          await this.keep(
            sitterId,
            profile.photoKey,
            ...profile.gallery.map((one) => one.photoKey),
          );
        }
        return added;
      },
      confirm: (email) => this.send(profileReportReceivedMail(email)),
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

  /** With a position, one of its gallery. */
  async copyPhoto(copyId: string, position?: number): Promise<Uint8Array | null> {
    const key = await this.repository.copyPhoto(copyId, position);
    return key ? this.photos.readReported(key) : null;
  }

  /** The sitter closes the notice about the photos of their gallery that were removed. */
  sawRemoval(sitterId: string): Promise<void> {
    return this.repository.sawRemoval(sitterId);
  }

  async decide(asked: ProfileDecision): Promise<ProfileDecisionRefusal | null> {
    const { sitterId, adminId, outcomes, hide, photos } = asked;
    const verdict = { outcomes, hide, photos, reason: asked.reason.trim() };
    const sanction = verdict.outcomes.includes('suspended') ? 'suspension' : 'no_action';
    const badly = decisionProblem(sanction, verdict.reason, asked.until, this.now());
    if (badly) return badly;
    const photo = verdict.outcomes.includes('photo_removed')
      ? await this.repository.photoOf(sitterId)
      : null;
    const galleryPrints = [];
    if (verdict.outcomes.includes('gallery_removed')) {
      for (const key of await this.repository.galleryKeys(sitterId, photos)) {
        // The small one too: it can also be downloaded from the profile.
        for (const size of galleryFiles(key)) {
          galleryPrints.push(await this.photos.fingerprint(size));
        }
      }
    }
    const decided = await this.repository.decide(
      {
        ...asked,
        ...verdict,
        print: photo && (await this.photos.fingerprint(photo)),
        galleryPrints,
        today: today(),
      },
      (state, involved) => profileDecisionProblem(state, { id: adminId, involved }, verdict),
    );
    if (typeof decided === 'string') return decided;
    // The team keeps a private one, to look again if the sitter asks for it.
    await this.keep(sitterId, decided.removedPhoto, ...decided.removedGallery);
    await this.photos.discard(
      decided.removedPhoto,
      ...decided.removedGallery.flatMap((key) => galleryFiles(key)),
    );
    if (decided.suspended) {
      await this.moderation.tellSuspended(decided.suspended, verdict.reason, asked.until);
    } else {
      this.tellSitter(decided, verdict);
    }
    // Someone may have reported it with their account and without it: one email is enough.
    const reporters = new Map(decided.reporters.map((one) => [one.email, one.reportedAt]));
    for (const [email, at] of reporters) {
      this.send(profileReportDecidedMail(email, verdict.outcomes, at, verdict.reason));
    }
    return null;
  }

  /** Nobody tells the sitter about reports that came to nothing (FR-011). */
  private tellSitter(
    { sitterEmail, toChange, before, removedPhoto, removedGallery }: ProfileDecided,
    { outcomes, reason }: ProfileVerdict,
  ): void {
    if (outcomes.includes('restored')) {
      const lifted = {
        hidden: before.hidden.length > 0,
        photo: before.photoRemoved,
        gallery: before.galleryRemoved,
      };
      this.send(profileRestoredMail(sitterEmail, lifted, reason, this.editUrl));
    } else if (toChange || removedPhoto || removedGallery.length > 0) {
      const measure = {
        hidden: toChange?.parts ?? [],
        photoRemoved: removedPhoto !== null,
        galleryRemoved: removedGallery.length,
      };
      this.send(profileMeasureMail(sitterEmail, measure, toChange?.reason ?? reason, this.editUrl));
    }
  }

  /** Run from time to time: what the profile showed is only needed while the decision can be discussed. */
  async forgetCopies(): Promise<void> {
    await this.photos.discard(...(await this.repository.forgetCopies(CONTACT_MONTHS)));
  }

  /** Worth less than the report: without it the team still has the words and what the profile shows now. */
  private async keep(sitterId: string, ...keys: (string | null)[]): Promise<void> {
    const there = keys.filter((key) => key !== null);
    await Promise.all(
      there.map((key) =>
        this.photos
          .keepReported(key)
          .catch((error: Error) =>
            this.log(`Photo of reported profile ${sitterId} not kept: ${error.message}`),
          ),
      ),
    );
    // The sitter may have erased their account meanwhile: their files went before these were made.
    await this.photos.discard(...(await this.repository.unused(there.map(reportedKey))));
  }

  /** After saving and without waiting: what was saved stands even if the email does not go out. */
  private send(mail: Mail): void {
    this.mailer.send(mail).catch((error: Error) => this.log(`Mail not sent: ${error.message}`));
  }
}
