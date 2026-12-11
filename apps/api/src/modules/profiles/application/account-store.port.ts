import type { Profile } from '../domain/profile.js';

/** Everything kept about one person. Secrets (password hash, tokens) are not part of it. */
export interface PersonalData {
  account: {
    name: string;
    email: string;
    emailVerified: boolean;
    createdAt: Date;
    termsVersion: string;
    termsAcceptedAt: Date;
    adultConfirmedAt: Date;
  };
  profile: Omit<Profile, 'userId'> | null;
  signInMethods: { provider: string; createdAt: Date }[];
  sessions: {
    ipAddress: string | null;
    userAgent: string | null;
    createdAt: Date;
    expiresAt: Date;
  }[];
}

export abstract class AccountStore {
  abstract read(userId: string): Promise<PersonalData | null>;
  /** Removes the account and everything that hangs from it. */
  abstract erase(userId: string): Promise<void>;
}
