import type { NewReport } from '../../reports/application/take-report.js';
import type { ProfileReportReason } from '../domain/profile-report.js';

/** What the public profile of a sitter shows, and what a report keeps of it. */
export interface ShownProfile {
  sitterId: string;
  firstName: string;
  lastName: string;
  city: string;
  description: string;
  photoKey: string | null;
}

export abstract class ProfileReportRepository {
  /** The profile, if anyone can see it now, with the email of the sitter. */
  abstract shown(sitterId: string): Promise<(ShownProfile & { email: string }) | null>;
  /**
   * Saves the report with a copy of what the profile shows; it uses the last copy if nothing changed
   * since. Neither is saved when this person has an open report of it.
   */
  abstract add(
    report: NewReport<ProfileReportReason>,
    profile: ShownProfile,
  ): Promise<'ADDED' | 'ALREADY_REPORTED'>;
}
