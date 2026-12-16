import {
  type Profile,
  type ProfileData,
  type PublicProfile,
  publicView,
} from '../domain/profile.js';
import type { ProfileRepository } from './profile-repository.port.js';

export interface Person {
  id: string;
  emailVerified: boolean;
}

export type SitterRefusal = 'EMAIL_NOT_VERIFIED' | 'PROFILE_REQUIRED';

export class Profiles {
  constructor(private readonly repository: ProfileRepository) {}

  find(userId: string): Promise<Profile | null> {
    return this.repository.find(userId);
  }

  save(userId: string, data: ProfileData): Promise<Profile> {
    return this.repository.save(userId, data);
  }

  async setSitter(
    person: Person,
    enabled: boolean,
  ): Promise<{ profile: Profile } | { refusal: SitterRefusal }> {
    // Offering care needs a verified email (FR-002). Stopping is always allowed.
    if (enabled && !person.emailVerified) return { refusal: 'EMAIL_NOT_VERIFIED' };
    const profile = await this.repository.setSitter(person.id, enabled);
    return profile ? { profile } : { refusal: 'PROFILE_REQUIRED' };
  }

  async publicProfile(userId: string): Promise<PublicProfile | null> {
    if (await this.repository.isHidden(userId)) return null;
    const profile = await this.repository.find(userId);
    return profile ? publicView(profile) : null;
  }
}
