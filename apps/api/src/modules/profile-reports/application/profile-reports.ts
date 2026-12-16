import type { Mailer } from '../../identity/application/mailer.port.js';
import type { PhotoLibrary } from '../../media/application/photo-library.js';
import { type Reporting, takeReport } from '../../reports/application/take-report.js';
import { type ProfileReportReason, profileReportProblem } from '../domain/profile-report.js';
import { profileReportReceivedMail } from './profile-report-mails.js';
import type { ProfileReportRepository, ShownProfile } from './profile-report-repository.port.js';

export type ProfileReportRefusal =
  | 'NOT_FOUND'
  | 'OWN_PROFILE'
  | 'DETAILS_REQUIRED'
  | 'ALREADY_REPORTED';

/** Reports of what the public profile of a sitter shows (spec 018). */
export class ProfileReports {
  constructor(
    private readonly repository: ProfileReportRepository,
    private readonly photos: Pick<PhotoLibrary, 'keepReported'>,
    private readonly mailer: Mailer,
    private readonly log: (message: string) => void,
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
        if (added === 'ADDED') await this.keepPhoto(profile);
        return added;
      },
      confirm: (email) => this.send(email),
    });
  }

  /** Worth less than the report: without it the team still has the words and what the profile shows now. */
  private async keepPhoto({ sitterId, photoKey }: ShownProfile): Promise<void> {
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
