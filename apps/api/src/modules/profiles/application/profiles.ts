import { type Profile, type ProfileData } from '../domain/profile.js';
import type { ProfileRepository, ToChange } from './profile-repository.port.js';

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

  toChange(userId: string): Promise<ToChange | null> {
    return this.repository.toChange(userId);
  }

  async save(
    userId: string,
    data: ProfileData,
  ): Promise<{ profile: Profile } | { refusal: 'UNKNOWN_POSTAL_CODE' }> {
    if (!(await this.repository.knowsPostalCode(data.postalCode))) {
      return { refusal: 'UNKNOWN_POSTAL_CODE' };
    }
    return { profile: await this.repository.save(userId, data) };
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
}
