import {
  EVIDENCE_KEY,
  galleryFiles,
  PHOTO_KEY,
  REPORTED_KEY,
  reportedKey,
  smallKey,
} from '../domain/photo.js';
import type { ImageProcessor } from './image-processor.port.js';
import type { PhotoStorage } from './photo-storage.port.js';

const fingerprint = async (bytes: Uint8Array) =>
  Buffer.from(await crypto.subtle.digest('SHA-256', new Uint8Array(bytes))).toString('hex');

/** The pictures people upload, whatever they are pictures of. */
export class PhotoLibrary {
  constructor(
    private readonly storage: PhotoStorage,
    private readonly images: ImageProcessor,
    private readonly reportError: (message: string) => void,
  ) {}

  /** Stores a clean copy under a new key. Null when the bytes are not an accepted picture. */
  async add(bytes: Uint8Array): Promise<string | null> {
    const picture = await this.images.toAvatar(bytes);
    if (!picture) return null;
    const key = `${crypto.randomUUID()}.webp`;
    await this.storage.put(key, picture);
    return key;
  }

  /**
   * Stores the two sizes of a photo of a gallery, and says how big the large one is. Null when it is not
   * a picture.
   */
  async addToGallery(
    bytes: Uint8Array,
  ): Promise<{ key: string; width: number; height: number } | null> {
    const picture = await this.images.toGallery(bytes);
    if (!picture) return null;
    const key = `${crypto.randomUUID()}.webp`;
    try {
      await this.storage.put(key, picture.large);
      await this.storage.put(smallKey(key), picture.small);
    } catch (error) {
      await this.discard(...galleryFiles(key));
      throw error;
    }
    return { key, width: picture.width, height: picture.height };
  }

  /** Stores a picture that proves something, apart from the public ones. Null when it is not a picture. */
  async addEvidence(bookingId: string, bytes: Uint8Array): Promise<string | null> {
    const picture = await this.images.toEvidence(bytes);
    if (!picture) return null;
    const key = `evidence/${bookingId}/${crypto.randomUUID()}.webp`;
    await this.storage.put(key, picture);
    return key;
  }

  async readEvidence(key: string): Promise<Uint8Array | null> {
    return EVIDENCE_KEY.test(key) ? this.storage.get(key) : null;
  }

  /** Keeps a public photo as it is now, apart, for whoever decides about a report of it. */
  async keepReported(key: string): Promise<void> {
    const bytes = await this.read(key);
    if (bytes) await this.storage.put(reportedKey(key), bytes);
  }

  async readReported(key: string): Promise<Uint8Array | null> {
    return REPORTED_KEY.test(key) ? this.storage.get(key) : null;
  }

  /** What tells this file from any other. That of an empty one if it is already gone. */
  async fingerprint(key: string): Promise<string> {
    return fingerprint((await this.read(key)) ?? new Uint8Array());
  }

  /**
   * Whether these bytes are one of those public photos: the photo itself, or the file it was made from,
   * be it for a profile or for a gallery.
   */
  async isSame(bytes: Uint8Array, ...prints: string[]): Promise<boolean> {
    if (prints.length === 0) return false;
    if (prints.includes(await fingerprint(bytes))) return true;
    const [avatar, gallery] = [
      await this.images.toAvatar(bytes),
      await this.images.toGallery(bytes),
    ];
    for (const made of [avatar, gallery?.large]) {
      if (made && prints.includes(await fingerprint(made))) return true;
    }
    return false;
  }

  async read(key: string): Promise<Uint8Array | null> {
    return PHOTO_KEY.test(key) ? this.storage.get(key) : null;
  }

  /** A file left behind is not worth failing the request over, but someone must know. */
  async discard(...keys: (string | null)[]): Promise<void> {
    for (const key of keys) {
      if (!key) continue;
      await this.storage
        .delete(key)
        .catch((error: Error) => this.reportError(`Photo ${key} not deleted: ${error.message}`));
    }
  }
}
