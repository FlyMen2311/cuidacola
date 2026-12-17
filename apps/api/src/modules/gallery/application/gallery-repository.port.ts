import type { Arranged, GalleryPhoto } from '../domain/gallery.js';

export type AddRefusal = 'SITTER_MODE_OFF' | 'GALLERY_FULL';
export type ArrangeRefusal = 'GALLERY_CHANGED' | 'CAPTION_TOO_LONG';

export abstract class GalleryRepository {
  /** In the order the sitter gave them. */
  abstract list(userId: string): Promise<GalleryPhoto[]>;
  /** Whether one more would be accepted now. `add` checks it again. */
  abstract refusal(userId: string): Promise<AddRefusal | null>;
  /**
   * Puts it at the end. Two at once never go over the maximum. `LOOK_AGAIN` when the team removed some
   * photo after `removed` was read: this could be it.
   */
  abstract add(
    userId: string,
    photo: GalleryPhoto,
    removed: readonly string[],
  ): Promise<AddRefusal | 'LOOK_AGAIN' | null>;
  abstract arrange(userId: string, asked: readonly Arranged[]): Promise<ArrangeRefusal | null>;
  /** The name of its file, or null when this person has no such photo. */
  abstract remove(userId: string, id: string): Promise<string | null>;
  /** The fingerprints of the photos the team removed, from the gallery or from the profile. */
  abstract removedPrints(userId: string): Promise<string[]>;
}
