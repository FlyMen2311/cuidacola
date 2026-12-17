/** Enough to see the home, and few enough to have to choose (spec 019, FR-003). */
export const MAX_GALLERY_PHOTOS = 8;
export const MAX_CAPTION = 100;

export interface Arranged {
  id: string;
  /** What it shows, in the sitter's words. Optional. */
  caption: string | null;
}

export interface GalleryPhoto extends Arranged {
  /** The large file; the small one has a name made from it. */
  photoKey: string;
  width: number;
  height: number;
}

export const hasRoom = (photos: number): boolean => photos < MAX_GALLERY_PHOTOS;

/**
 * The gallery as the sitter left it: the whole of it, in order, with the first photo as the main one.
 * A list that is not the photos there are now comes from a screen that is out of date.
 */
export function arrange(
  there: readonly string[],
  asked: readonly Arranged[],
): Arranged[] | 'GALLERY_CHANGED' | 'CAPTION_TOO_LONG' {
  const ids = new Set(asked.map((one) => one.id));
  const same =
    asked.length === there.length && ids.size === there.length && there.every((id) => ids.has(id));
  if (!same) return 'GALLERY_CHANGED';
  // One line, whatever was pasted.
  const photos = asked.map(({ id, caption }) => ({
    id,
    caption: caption?.trim().replace(/\s+/g, ' ') || null,
  }));
  return photos.some((one) => (one.caption?.length ?? 0) > MAX_CAPTION)
    ? 'CAPTION_TOO_LONG'
    : photos;
}
