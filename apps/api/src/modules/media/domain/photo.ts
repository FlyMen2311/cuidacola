export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Keys are random, so a photo cannot be guessed and a new one is never served from a stale cache. */
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

/**
 * Pictures that prove something in a dispute live under their own prefix. The public route only
 * serves `PHOTO_KEY`, so none of these can be reached by guessing or sharing an address.
 */
export const EVIDENCE_KEY = new RegExp(`^evidence/${UUID}/${UUID}\\.webp$`);

/**
 * The copy of a public photo that someone reported: the same name under a prefix of its own, so it is
 * found again after the original goes away and, like the evidence, has no public address.
 */
export const reportedKey = (photoKey: string) => `reported/${photoKey}`;
export const REPORTED_KEY = new RegExp(`^reported/${UUID}\\.webp$`);

/** A public photo: that of a profile or a pet, or either of the two sizes of one of a gallery. */
export const PHOTO_KEY = new RegExp(`^${UUID}(-s)?\\.webp$`);

/** The small size of a photo of a gallery, which is kept next to the large one. */
export const smallKey = (photoKey: string) => photoKey.replace(/\.webp$/, '-s.webp');

/** All that is stored of a photo of a gallery. */
export const galleryFiles = (photoKey: string) => [photoKey, smallKey(photoKey)];
