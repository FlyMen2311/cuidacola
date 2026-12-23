import type { ProfilePart } from '../../profile-reports/domain/profile-report.js';
import type { Profile, ProfileData } from '../domain/profile.js';

export interface ToChange {
  /** What keeps the profile hidden (spec 018). */
  hidden: ProfilePart[];
  /** The photo was removed and there is no other yet. */
  photo: boolean;
  reasons: string[];
  /** Why photos of their gallery were removed, until they close the notice (spec 019, D12). */
  gallery: string[];
}

export abstract class ProfileRepository {
  abstract find(userId: string): Promise<Profile | null>;
  /** Whether the search knows it: a sitter anywhere else would never come out. */
  abstract knowsPostalCode(code: string): Promise<boolean>;
  /** Creates or replaces the details; the sitter mode is left as it was. */
  abstract save(userId: string, data: ProfileData): Promise<Profile>;
  /** Null when the person has no profile yet. */
  abstract setSitter(userId: string, enabled: boolean): Promise<Profile | null>;
  /** What the team asks them to change now, and what it removed. Null when there is nothing to tell. */
  abstract toChange(userId: string): Promise<ToChange | null>;
  /** The fingerprints of the photos the team removed and does not accept again (specs 018 and 019). */
  abstract removedPrints(userId: string): Promise<string[]>;
  /**
   * Swaps the photo and says which one it replaced. Null when there is no profile. `LOOK_AGAIN` when the
   * team removed some photo after `removed` was read: this could be it.
   */
  abstract setPhoto(
    userId: string,
    key: string,
    removed: readonly string[],
  ): Promise<{ previous: string | null } | 'LOOK_AGAIN' | null>;
  /** Leaves them without a photo, and says which one it was. Null when there is no profile. */
  abstract clearPhoto(userId: string): Promise<{ previous: string | null } | null>;
}
