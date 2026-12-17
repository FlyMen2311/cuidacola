import type { GalleryPhoto } from '../../gallery/domain/gallery.js';
import type { Decided } from '../../moderation/application/moderation-repository.port.js';
import type { NewReport } from '../../reports/application/take-report.js';
import type {
  ProfileOutcome,
  ProfilePart,
  ProfileReportReason,
  ProfileState,
  ProfileVerdict,
} from '../domain/profile-report.js';

/** What the public profile of a sitter shows, and what a report keeps of it. */
export interface ShownProfile {
  sitterId: string;
  firstName: string;
  lastName: string;
  city: string;
  description: string;
  photoKey: string | null;
  /** In order. */
  gallery: GalleryPhoto[];
}

interface Listed {
  sitterId: string;
  firstName: string;
  lastInitial: string;
  photoKey: string | null;
}

export interface Measure {
  /** What is hidden and not corrected yet. */
  hidden: ProfilePart[];
  photoRemoved: boolean;
  /** One photo of the gallery, or more. There is nothing to correct: the rest is still seen. */
  galleryRemoved: boolean;
}

export interface ProfileFile {
  state: ProfileState;
  /** Whether the administrator who looks has something to do with this person. */
  involved: boolean;
  now: Omit<Listed, 'sitterId'> & { city: string; description: string; gallery: GalleryPhoto[] };
  /** Changes with anything of `now`, so nobody decides about what they did not see. */
  version: string;
  /** Whether anyone can see it now. */
  visible: boolean;
  measure: Measure;
  /** The one in force, whatever it was for. */
  suspension: { id: string; until: Date | null } | null;
  /** The oldest first, like the reports and the decisions. */
  copies: {
    id: string;
    firstName: string;
    lastInitial: string;
    city: string;
    description: string;
    hasPhoto: boolean;
    /** `id`: that of the photo of `now` that is the same file, if it is still there. */
    gallery: { position: number; caption: string | null; id: string | null }[];
    createdAt: Date;
  }[];
  reports: {
    reason: string;
    details: string | null;
    withAccount: boolean;
    open: boolean;
    copyId: string | null;
    createdAt: Date;
  }[];
  decisions: { outcome: ProfileOutcome; reason: string; decidedAt: Date; decidedBy: string }[];
}

export interface ProfileDecision extends ProfileVerdict {
  sitterId: string;
  adminId: string;
  /** The one of the file they looked at. */
  version: string;
  /** Only to suspend: when it ends, or empty until someone lifts it. */
  until: Date | null;
}

export interface ProfileDecided {
  sitterEmail: string;
  /** Whose reports it closes or, to undo a measure, also those that led to it. */
  reporters: { email: string; reportedAt: Date }[];
  /** All that they have to change now to be seen again, and why; empty if this decision hides nothing. */
  toChange: { parts: ProfilePart[]; reason: string } | null;
  /** What was in force before. */
  before: Measure;
  removedPhoto: string | null;
  /** The large file of each photo of the gallery that it removed. */
  removedGallery: string[];
  suspended: (Decided & { suspensionId: string }) | null;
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
  /** Those with open reports, the oldest first. */
  abstract queue(): Promise<(Listed & { reports: number; since: Date })[]>;
  /** Those with a measure, corrected or not, or suspended because of it; the latest first. */
  abstract measured(
    limit: number,
  ): Promise<(Listed & Measure & { suspended: boolean; corrected: boolean; measuredAt: Date })[]>;
  abstract file(sitterId: string, adminId: string): Promise<ProfileFile | null>;
  /** The private photo of a copy or, with a position, one of its gallery. */
  abstract copyPhoto(copyId: string, position?: number): Promise<string | null>;
  abstract photoOf(sitterId: string): Promise<string | null>;
  /** The sitter knows about the photos of the gallery that were removed. */
  abstract sawRemoval(sitterId: string): Promise<void>;
  /** The large files of these photos of the gallery; those that are not there are left out. */
  abstract galleryKeys(sitterId: string, ids: readonly string[]): Promise<string[]>;
  /**
   * Takes the decision and closes the reports, if `check` finds no problem with how things are in that
   * moment. `print` is the fingerprint of the photo and `galleryPrints` those of the photos of the
   * gallery, only to remove them. Says which ones it removed, and what the suspension did.
   */
  abstract decide<Problem extends string>(
    decision: ProfileDecision & { print: string | null; galleryPrints: string[]; today: string },
    check: (state: ProfileState, involved: boolean) => Problem | null,
  ): Promise<Problem | 'NOT_FOUND' | 'PROFILE_CHANGED' | ProfileDecided>;
  /**
   * Erases the copies whose last report was decided over `months` ago. Returns the private photos that
   * no copy needs now.
   */
  abstract forgetCopies(months: number): Promise<string[]>;
  /** Which of these private photos no copy shows. */
  abstract unused(keys: string[]): Promise<string[]>;
}
