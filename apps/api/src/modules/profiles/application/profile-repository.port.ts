import type { Profile, ProfileData } from '../domain/profile.js';

export abstract class ProfileRepository {
  abstract find(userId: string): Promise<Profile | null>;
  /** Creates or replaces the details; the sitter mode is left as it was. */
  abstract save(userId: string, data: ProfileData): Promise<Profile>;
  /** Null when the person has no profile yet. */
  abstract setSitter(userId: string, enabled: boolean): Promise<Profile | null>;
  /** The fingerprint of the photo the team removed and does not accept again (spec 018). */
  abstract removedPhoto(userId: string): Promise<string | null>;
  /** Swaps the photo and says which one it replaced. Null when there is no profile. */
  abstract setPhoto(
    userId: string,
    key: string | null,
  ): Promise<{ previous: string | null } | null>;
}
