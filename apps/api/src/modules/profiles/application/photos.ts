import { PHOTO_KEY } from '../domain/photo.js';
import type { ImageProcessor } from './image-processor.port.js';
import type { PhotoStorage } from './photo-storage.port.js';
import type { ProfileRepository } from './profile-repository.port.js';

export type PhotoRefusal = 'NOT_AN_IMAGE' | 'PROFILE_REQUIRED';

export class Photos {
  constructor(
    private readonly profiles: ProfileRepository,
    private readonly storage: PhotoStorage,
    private readonly images: ImageProcessor,
    private readonly reportError: (message: string) => void,
  ) {}

  async replace(userId: string, bytes: Uint8Array): Promise<{ key: string } | PhotoRefusal> {
    if (!(await this.profiles.find(userId))) return 'PROFILE_REQUIRED';
    const avatar = await this.images.toAvatar(bytes);
    if (!avatar) return 'NOT_AN_IMAGE';

    const key = `${crypto.randomUUID()}.webp`;
    await this.storage.put(key, avatar);
    const changed = await this.profiles.setPhoto(userId, key);
    // The account can disappear while the picture uploads.
    await this.discard(changed ? changed.previous : key);
    return changed ? { key } : 'PROFILE_REQUIRED';
  }

  async remove(userId: string): Promise<void> {
    const changed = await this.profiles.setPhoto(userId, null);
    await this.discard(changed?.previous ?? null);
  }

  async read(key: string): Promise<Uint8Array | null> {
    return PHOTO_KEY.test(key) ? this.storage.get(key) : null;
  }

  /** A file left behind is not worth failing the request over, but someone must know. */
  async discard(key: string | null): Promise<void> {
    if (!key) return;
    await this.storage
      .delete(key)
      .catch((error: Error) => this.reportError(`Photo ${key} not deleted: ${error.message}`));
  }
}
