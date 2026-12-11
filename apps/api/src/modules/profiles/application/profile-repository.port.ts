import type { Profile, ProfileData } from '../domain/profile.js';

export abstract class ProfileRepository {
  abstract find(userId: string): Promise<Profile | null>;
  /** Creates or replaces the details; the sitter mode is left as it was. */
  abstract save(userId: string, data: ProfileData): Promise<Profile>;
  /** Null when the person has no profile yet. */
  abstract setSitter(userId: string, enabled: boolean): Promise<Profile | null>;
}
