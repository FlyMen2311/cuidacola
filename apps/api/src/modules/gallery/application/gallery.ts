import type { PhotoLibrary } from '../../media/application/photo-library.js';
import { galleryFiles } from '../../media/domain/photo.js';
import type { Arranged, GalleryPhoto } from '../domain/gallery.js';
import type { AddRefusal, ArrangeRefusal, GalleryRepository } from './gallery-repository.port.js';

export type UploadRefusal = AddRefusal | 'NOT_AN_IMAGE' | 'PHOTO_REMOVED';

/** The photos of their home and their care that a sitter chooses to show (spec 019). */
export class Gallery {
  constructor(
    private readonly repository: GalleryRepository,
    private readonly library: PhotoLibrary,
  ) {}

  mine(userId: string): Promise<GalleryPhoto[]> {
    return this.repository.list(userId);
  }

  async add(userId: string, bytes: Uint8Array): Promise<GalleryPhoto | UploadRefusal> {
    // Before working on a picture that would not be kept.
    const refused = await this.repository.refusal(userId);
    if (refused) return refused;
    let removed = await this.repository.removedPrints(userId);
    if (await this.library.isSame(bytes, ...removed)) return 'PHOTO_REMOVED';
    const stored = await this.library.addToGallery(bytes);
    if (!stored) return 'NOT_AN_IMAGE';
    const { key: photoKey, width, height } = stored;
    const photo = { id: crypto.randomUUID(), photoKey, width, height, caption: null };
    try {
      let late: UploadRefusal | 'LOOK_AGAIN' | null = await this.repository.add(
        userId,
        photo,
        removed,
      );
      while (late === 'LOOK_AGAIN') {
        removed = await this.repository.removedPrints(userId);
        late = (await this.library.isSame(bytes, ...removed))
          ? 'PHOTO_REMOVED'
          : await this.repository.add(userId, photo, removed);
      }
      if (!late) return photo;
      await this.library.discard(...galleryFiles(photoKey));
      return late;
    } catch (error) {
      await this.library.discard(...galleryFiles(photoKey));
      throw error;
    }
  }

  arrange(userId: string, asked: readonly Arranged[]): Promise<ArrangeRefusal | null> {
    return this.repository.arrange(userId, asked);
  }

  /** False when this person has no such photo. */
  async remove(userId: string, id: string): Promise<boolean> {
    const photoKey = await this.repository.remove(userId, id);
    if (!photoKey) return false;
    await this.library.discard(...galleryFiles(photoKey));
    return true;
  }
}
