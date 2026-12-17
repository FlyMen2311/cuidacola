import type { PhotoLibrary } from '../../media/application/photo-library.js';
import type { ProfileRepository } from './profile-repository.port.js';

export type PhotoRefusal = 'NOT_AN_IMAGE' | 'PROFILE_REQUIRED' | 'PHOTO_REMOVED';

/** The profile picture. */
export class Photos {
  constructor(
    private readonly profiles: ProfileRepository,
    private readonly library: PhotoLibrary,
  ) {}

  async replace(userId: string, bytes: Uint8Array): Promise<{ key: string } | PhotoRefusal> {
    if (!(await this.profiles.find(userId))) return 'PROFILE_REQUIRED';
    let removed = await this.profiles.removedPrints(userId);
    if (await this.library.isSame(bytes, ...removed)) return 'PHOTO_REMOVED';
    const key = await this.library.add(bytes);
    if (!key) return 'NOT_AN_IMAGE';
    let changed = await this.profiles.setPhoto(userId, key, removed);
    while (changed === 'LOOK_AGAIN') {
      removed = await this.profiles.removedPrints(userId);
      if (await this.library.isSame(bytes, ...removed)) {
        await this.library.discard(key);
        return 'PHOTO_REMOVED';
      }
      changed = await this.profiles.setPhoto(userId, key, removed);
    }
    // The account can disappear while the picture uploads.
    await this.library.discard(changed ? changed.previous : key);
    return changed ? { key } : 'PROFILE_REQUIRED';
  }

  async remove(userId: string): Promise<void> {
    const changed = await this.profiles.clearPhoto(userId);
    await this.library.discard(changed?.previous ?? null);
  }
}
