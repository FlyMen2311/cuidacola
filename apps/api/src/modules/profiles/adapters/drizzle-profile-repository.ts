import { Inject, Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { profile, profileMeasure, sitterOffer } from '../../../database/schema.js';
import { hiddenParts } from '../../profile-reports/domain/profile-report.js';
import { ProfileRepository, type ToChange } from '../application/profile-repository.port.js';
import { type Profile, type ProfileData, publicName } from '../domain/profile.js';

const columns = {
  userId: profile.userId,
  firstName: profile.firstName,
  lastName: profile.lastName,
  postalCode: profile.postalCode,
  city: profile.city,
  phone: profile.phone,
  sitterEnabled: profile.sitterEnabled,
  photoKey: profile.photoKey,
};

@Injectable()
export class DrizzleProfileRepository extends ProfileRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async find(userId: string): Promise<Profile | null> {
    const [row] = await this.db.select(columns).from(profile).where(eq(profile.userId, userId));
    return row ?? null;
  }

  async save(userId: string, data: ProfileData): Promise<Profile> {
    const [row] = await this.db
      .insert(profile)
      .values({ userId, ...data })
      .onConflictDoUpdate({ target: profile.userId, set: { ...data, updatedAt: sql`now()` } })
      .returning(columns);
    if (!row) throw new Error('Saving a profile returned no row');
    return row;
  }

  async setSitter(userId: string, enabled: boolean): Promise<Profile | null> {
    const [row] = await this.db
      .update(profile)
      .set({ sitterEnabled: enabled, updatedAt: sql`now()` })
      .where(eq(profile.userId, userId))
      .returning(columns);
    return row ?? null;
  }

  async toChange(userId: string): Promise<ToChange | null> {
    const [row] = await this.db
      .select({
        firstName: profile.firstName,
        lastName: profile.lastName,
        photoKey: profile.photoKey,
        description: sitterOffer.description,
        measure: profileMeasure,
      })
      .from(profileMeasure)
      .innerJoin(profile, eq(profile.userId, profileMeasure.userId))
      .leftJoin(sitterOffer, eq(sitterOffer.userId, profileMeasure.userId))
      .where(eq(profileMeasure.userId, userId));
    if (!row) return null;
    const { measure } = row;
    const hidden = hiddenParts(
      { name: measure.hiddenName, description: measure.hiddenDescription },
      { name: publicName(row.firstName, row.lastName), description: row.description ?? '' },
    );
    const photo = measure.photoHash !== null && row.photoKey === null;
    if (hidden.length === 0 && !photo) return null;
    const reasons = [hidden.length > 0 && measure.hiddenReason, photo && measure.photoReason];
    return {
      hidden,
      photo,
      reasons: [...new Set(reasons.filter((one) => typeof one === 'string'))],
    };
  }

  async removedPhoto(userId: string): Promise<string | null> {
    const [row] = await this.db
      .select({ print: profileMeasure.photoHash })
      .from(profileMeasure)
      .where(eq(profileMeasure.userId, userId));
    return row?.print ?? null;
  }

  async setPhoto(userId: string, key: string | null): Promise<{ previous: string | null } | null> {
    return this.db.transaction(async (tx) => {
      // Locked so that two uploads at once cannot both miss the other's file.
      const [row] = await tx
        .select({ previous: profile.photoKey })
        .from(profile)
        .where(eq(profile.userId, userId))
        .for('update');
      if (!row) return null;
      await tx
        .update(profile)
        .set({ photoKey: key, updatedAt: sql`now()` })
        .where(eq(profile.userId, userId));
      return row;
    });
  }
}
