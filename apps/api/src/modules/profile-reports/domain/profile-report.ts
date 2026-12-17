import { MIN_REASON, type Reporter } from '../../reports/domain/text-report.js';

/**
 * Why someone reports the public profile of a sitter. It is about what the profile shows: how the
 * person behaved is reported from a booking (spec 011, FR-001).
 */
export const PROFILE_REPORT_REASONS = [
  'offensive',
  'personal_data',
  // The photo is not theirs, or they pass for someone else.
  'impersonation',
  // Asks to write or pay outside, or is an advertisement.
  'outside_or_spam',
  'danger',
  'false_claims',
  'other',
] as const;
export type ProfileReportReason = (typeof PROFILE_REPORT_REASONS)[number];

/** Nobody can check these without knowing what is meant. */
const NEED_DETAILS: readonly ProfileReportReason[] = ['false_claims', 'other'];

/** Whether a report is well formed. Being able to see the profile is checked before. */
export function profileReportProblem(
  sitterId: string,
  reporter: Reporter,
  reason: ProfileReportReason,
  details: string | null,
): 'OWN_PROFILE' | 'DETAILS_REQUIRED' | null {
  if ('userId' in reporter && reporter.userId === sitterId) return 'OWN_PROFILE';
  return NEED_DETAILS.includes(reason) && !details?.trim() ? 'DETAILS_REQUIRED' : null;
}

/** What may have to be corrected before a hidden profile is seen again. */
export const PROFILE_PARTS = ['name', 'description'] as const;
export type ProfilePart = (typeof PROFILE_PARTS)[number];

const plain = (text: string) => text.toLowerCase().replace(/\s+/g, '');

/**
 * What keeps a profile hidden: the parts that still say what they said when they were hidden. Nothing
 * has to lift the measure, and going back to the old words brings it back (FR-009).
 */
export const hiddenParts = (
  hidden: Record<ProfilePart, string | null>,
  now: Record<ProfilePart, string>,
): ProfilePart[] =>
  PROFILE_PARTS.filter((part) => {
    const was = hidden[part];
    return was !== null && plain(was) === plain(now[part]);
  });

export const PROFILE_OUTCOMES = [
  'kept',
  'photo_removed',
  'gallery_removed',
  'hidden',
  'suspended',
  'restored',
] as const;
export type ProfileOutcome = (typeof PROFILE_OUTCOMES)[number];

/** How a profile stands when someone is about to decide. */
export interface ProfileState {
  hasPhoto: boolean;
  /** The photos of the gallery there are now (spec 019). */
  gallery: readonly string[];
  /** What is hidden and not corrected yet. */
  hidden: ProfilePart[];
  /** A photo was removed, and that same one cannot be uploaded again. */
  photoBanned: boolean;
  /** The same for one of the gallery, or more. */
  galleryBanned: boolean;
  suspended: boolean;
  /** The administrators who took the measures in force now. */
  measuresBy: string[];
  openReports: number;
}

export interface ProfileVerdict {
  outcomes: readonly ProfileOutcome[];
  /** Only to hide it: what is wrong with it. */
  hide: readonly ProfilePart[];
  /** Only to remove photos of the gallery: which ones. */
  photos: readonly string[];
  reason: string;
}

export interface Decider {
  id: string;
  /** They reported this profile, or have or had a booking with the sitter (FR-010). */
  involved: boolean;
}

export type ProfileDecisionProblem =
  | 'REASON_TOO_SHORT'
  | 'BAD_COMBINATION'
  | 'HIDE_REQUIRED'
  | 'PHOTOS_REQUIRED'
  | 'NO_PHOTO'
  | 'ALREADY_DECIDED'
  | 'CONFLICT_OF_INTEREST';

/**
 * Who took what is in force now, so that somebody else undoes it. A hidden part that was corrected no
 * longer counts, and undoing takes away all that was there. The decisions, the oldest first.
 */
export function measuresInForce(
  decisions: { decidedBy: string; outcome: ProfileOutcome }[],
  now: Pick<ProfileState, 'hidden' | 'photoBanned' | 'galleryBanned'>,
): string[] {
  const since = decisions.findLastIndex((one) => one.outcome === 'restored') + 1;
  return decisions
    .slice(since)
    .filter(
      ({ outcome }) =>
        (outcome === 'hidden' && now.hidden.length > 0) ||
        (outcome === 'photo_removed' && now.photoBanned) ||
        (outcome === 'gallery_removed' && now.galleryBanned),
    )
    .map((one) => one.decidedBy);
}

/** What can be decided at once, with one reason (FR-006; spec 019, FR-012). */
const TOGETHER: readonly ProfileOutcome[] = ['photo_removed', 'gallery_removed', 'hidden'];

/** When the hiding or the removing that undoing would take away was decided. The oldest first. */
export const measuredOn = (decisions: { decidedAt: Date; outcome: ProfileOutcome }[]): Date[] =>
  decisions
    .slice(decisions.findLastIndex((one) => one.outcome === 'restored') + 1)
    .filter(({ outcome }) => TOGETHER.includes(outcome))
    .map((one) => one.decidedAt);

const goTogether = (outcomes: readonly ProfileOutcome[]) =>
  outcomes.length === 1 ||
  (outcomes.length > 1 &&
    new Set(outcomes).size === outcomes.length &&
    outcomes.every((one) => TOGETHER.includes(one)));

const canUndo = (profile: ProfileState) =>
  profile.hidden.length > 0 || profile.photoBanned || profile.galleryBanned;

/** Whether this administrator may take this decision now. */
export function profileDecisionProblem(
  profile: ProfileState,
  admin: Decider,
  { outcomes, hide, photos, reason }: ProfileVerdict,
): ProfileDecisionProblem | null {
  if (reason.trim().length < MIN_REASON) return 'REASON_TOO_SHORT';
  const hides = outcomes.includes('hidden');
  const clears = outcomes.includes('gallery_removed');
  if (!goTogether(outcomes)) return 'BAD_COMBINATION';
  if ((!hides && hide.length > 0) || (!clears && photos.length > 0)) return 'BAD_COMBINATION';
  if (hides && hide.length === 0) return 'HIDE_REQUIRED';
  if (clears && photos.length === 0) return 'PHOTOS_REQUIRED';
  if (admin.involved) return 'CONFLICT_OF_INTEREST';
  if (outcomes.includes('restored')) {
    if (!canUndo(profile)) return 'ALREADY_DECIDED';
    return profile.measuresBy.includes(admin.id) ? 'CONFLICT_OF_INTEREST' : null;
  }
  if (profile.openReports === 0) return 'ALREADY_DECIDED';
  if (outcomes.includes('suspended') && profile.suspended) return 'ALREADY_DECIDED';
  if (hides && hide.every((part) => profile.hidden.includes(part))) return 'ALREADY_DECIDED';
  if (photos.some((id) => !profile.gallery.includes(id))) return 'NO_PHOTO';
  return outcomes.includes('photo_removed') && !profile.hasPhoto ? 'NO_PHOTO' : null;
}

/** What this administrator may decide now, to offer nothing that would be refused. */
export const profileOptions = (profile: ProfileState, admin: Decider): ProfileOutcome[] =>
  PROFILE_OUTCOMES.filter((outcome) => {
    const complete = {
      outcomes: [outcome],
      hide: outcome === 'hidden' ? PROFILE_PARTS : [],
      photos: outcome === 'gallery_removed' ? profile.gallery : [],
      reason: 'x'.repeat(MIN_REASON),
    };
    return profileDecisionProblem(profile, admin, complete) === null;
  });

/** Whether there is something to decide, only not for this administrator. */
export const isForAnother = (profile: ProfileState, admin: Decider): boolean =>
  (profile.openReports > 0 || canUndo(profile)) && profileOptions(profile, admin).length === 0;
