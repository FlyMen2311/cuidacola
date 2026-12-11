import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { account, profile, session, user, verification } from '../../../database/schema.js';
import { AccountStore, type PersonalData } from '../application/account-store.port.js';

@Injectable()
export class DrizzleAccountStore extends AccountStore {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  // Columns are listed one by one: a new secret column must not end up in the export.
  async read(userId: string): Promise<PersonalData | null> {
    const [owner] = await this.db
      .select({
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
        termsVersion: user.termsVersion,
        termsAcceptedAt: user.termsAcceptedAt,
        adultConfirmedAt: user.adultConfirmedAt,
      })
      .from(user)
      .where(eq(user.id, userId));
    if (!owner) return null;

    const [details] = await this.db
      .select({
        firstName: profile.firstName,
        lastName: profile.lastName,
        postalCode: profile.postalCode,
        city: profile.city,
        phone: profile.phone,
        sitterEnabled: profile.sitterEnabled,
      })
      .from(profile)
      .where(eq(profile.userId, userId));
    const signInMethods = await this.db
      .select({ provider: account.providerId, createdAt: account.createdAt })
      .from(account)
      .where(eq(account.userId, userId));
    const sessions = await this.db
      .select({
        ipAddress: session.ipAddress,
        userAgent: session.userAgent,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
      })
      .from(session)
      .where(eq(session.userId, userId));

    return { account: owner, profile: details ?? null, signInMethods, sessions };
  }

  async erase(userId: string): Promise<void> {
    await this.db.transaction(async (tx) => {
      // Pending password-reset links point at the account without a foreign key.
      await tx.delete(verification).where(eq(verification.value, userId));
      // Sessions, sign-in methods and the profile go with it (cascade).
      await tx.delete(user).where(eq(user.id, userId));
    });
  }
}
