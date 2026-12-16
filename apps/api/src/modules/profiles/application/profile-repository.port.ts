import type { Profile, ProfileData } from '../domain/profile.js';

export abstract class ProfileRepository {
  abstract find(userId: string): Promise<Profile | null>;
  /** Whether the team hides it from everyone else now (spec 018). */
  abstract isHidden(userId: string): Promise<boolean>;
  /** Creates or replaces the details; the sitter mode is left as it was. */
  abstract save(userId: string, data: ProfileData): Promise<Profile>;
  /** Null when the person has no profile yet. */
  abstract setSitter(userId: string, enabled: boolean): Promise<Profile | null>;
  /** Swaps the photo and says which one it replaced. Null when there is no profile. */
  abstract setPhoto(
    userId: string,
    key: string | null,
  ): Promise<{ previous: string | null } | null>;
}
