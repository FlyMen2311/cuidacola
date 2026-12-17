import type { AdminProfileResponse } from '@cuidacola/api-client';

export type ProfileFile = AdminProfileResponse;
export type ProfileOutcome = ProfileFile['options'][number];
export type ProfilePart = ProfileFile['measure']['hidden'][number];
/** Removing the photo and hiding the profile can be decided at once (spec 018, FR-006). */
export type ProfileMeasure = ProfileOutcome | 'both';
export type HideChoice = ProfilePart | 'name_description';

export const OUTCOMES: Record<ProfileMeasure, ProfileOutcome[]> = {
  kept: ['kept'],
  photo_removed: ['photo_removed'],
  gallery_removed: ['gallery_removed'],
  hidden: ['hidden'],
  both: ['photo_removed', 'hidden'],
  suspended: ['suspended'],
  restored: ['restored'],
};
export const HIDES: Record<HideChoice, ProfilePart[]> = {
  name: ['name'],
  description: ['description'],
  name_description: ['name', 'description'],
};

export const measureChoices = (options: ProfileOutcome[]): ProfileMeasure[] =>
  (Object.keys(OUTCOMES) as ProfileMeasure[]).filter(
    (one) =>
      // The panel cannot say which photos yet, and without them it is refused (spec 019, T008).
      one !== 'gallery_removed' && OUTCOMES[one].every((outcome) => options.includes(outcome)),
  );

/** What can still be hidden: not what is hidden already. */
export const hideChoices = (hidden: ProfilePart[]): HideChoice[] =>
  (Object.keys(HIDES) as HideChoice[]).filter((one) =>
    HIDES[one].every((part) => !hidden.includes(part)),
  );

type Shown = Pick<ProfileFile['now'], 'firstName' | 'lastInitial' | 'city' | 'description'>;

/** What the sitter changed since it was reported. The photos are there to be looked at. */
export const changedSince = (copy: Shown, now: Shown): (ProfilePart | 'city')[] => [
  ...(copy.firstName !== now.firstName || copy.lastInitial !== now.lastInitial
    ? (['name'] as const)
    : []),
  ...(copy.description !== now.description ? (['description'] as const) : []),
  ...(copy.city !== now.city ? (['city'] as const) : []),
];

/** Two measures taken at once are two lines of the record, with one reason. */
export function together(decisions: ProfileFile['decisions']) {
  const grouped = new Map<
    string,
    { outcomes: ProfileOutcome[]; reason: string; decidedAt: string; byMe: boolean }
  >();
  for (const { outcome, ...one } of decisions) {
    const same = grouped.get(one.decidedAt);
    if (same) same.outcomes.push(outcome);
    else grouped.set(one.decidedAt, { ...one, outcomes: [outcome] });
  }
  return [...grouped.values()];
}
