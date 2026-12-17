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
  (Object.keys(OUTCOMES) as ProfileMeasure[]).filter((one) =>
    OUTCOMES[one].every((outcome) => options.includes(outcome)),
  );

/** Whether photos of the gallery can go with this measure (spec 019, D9). */
export const takesPhotos = (measure: ProfileMeasure, options: ProfileOutcome[]): boolean =>
  options.includes('gallery_removed') &&
  OUTCOMES[measure].some((one) => ['gallery_removed', 'photo_removed', 'hidden'].includes(one));

/** All that is decided: choosing photos adds the measure about the gallery to the other ones. */
export const outcomesOf = (measure: ProfileMeasure, photos: string[]): ProfileOutcome[] =>
  photos.length > 0 && !OUTCOMES[measure].includes('gallery_removed')
    ? [...OUTCOMES[measure], 'gallery_removed']
    : OUTCOMES[measure];

/** What can still be hidden: not what is hidden already. */
export const hideChoices = (hidden: ProfilePart[]): HideChoice[] =>
  (Object.keys(HIDES) as HideChoice[]).filter((one) =>
    HIDES[one].every((part) => !hidden.includes(part)),
  );

type Shown = Pick<ProfileFile['now'], 'firstName' | 'lastInitial' | 'city' | 'description'> & {
  gallery: { id: string | null; caption: string | null }[];
};

const sameGallery = (copy: Shown, now: Shown) =>
  copy.gallery.length === now.gallery.length &&
  copy.gallery.every(
    ({ id, caption }, n) => id === now.gallery[n]?.id && caption === now.gallery[n]?.caption,
  );

/** What the sitter changed since it was reported. The photo of the profile is there to be looked at. */
export const changedSince = (copy: Shown, now: Shown): (ProfilePart | 'city' | 'gallery')[] => [
  ...(copy.firstName !== now.firstName || copy.lastInitial !== now.lastInitial
    ? (['name'] as const)
    : []),
  ...(copy.description !== now.description ? (['description'] as const) : []),
  ...(copy.city !== now.city ? (['city'] as const) : []),
  ...(sameGallery(copy, now) ? [] : (['gallery'] as const)),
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

interface Standing {
  hidden: ProfilePart[];
  photoRemoved: boolean;
  galleryRemoved: boolean;
  suspended: boolean;
  corrected: boolean;
}

/** In the list of those with a measure. Photos removed from a gallery leave nothing to correct. */
export const statusOf = ({
  hidden,
  photoRemoved,
  galleryRemoved,
  suspended,
  corrected,
}: Standing) => {
  if (suspended) return 'suspended';
  if (corrected) return 'corrected';
  return galleryRemoved && !photoRemoved && hidden.length === 0 ? 'gallery' : 'pending';
};
