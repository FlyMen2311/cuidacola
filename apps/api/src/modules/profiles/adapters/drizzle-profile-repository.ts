import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { removedPrints, removedSince } from '../../../database/removed-photos.js';
import {
  postalArea,
  profile,
  profileMeasure,
  removedPhoto,
  sitterOffer,
} from '../../../database/schema.js';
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

  async knowsPostalCode(code: string): Promise<boolean> {
    const found = await this.db
      .select({ code: postalArea.code })
      .from(postalArea)
      .where(eq(postalArea.code, code));
    return found.length > 0;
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
      .from(profile)
      .leftJoin(profileMeasure, eq(profileMeasure.userId, profile.userId))
      .leftJoin(sitterOffer, eq(sitterOffer.userId, profile.userId))
      .where(eq(profile.userId, userId));
    if (!row) return null;
    const { measure } = row;
    const hidden = hiddenParts(
      { name: measure?.hiddenName ?? null, description: measure?.hiddenDescription ?? null },
      { name: publicName(row.firstName, row.lastName), description: row.description ?? '' },
    );
    const photo = row.photoKey === null && (measure?.photoHash ?? null) !== null;
    const unseen = await this.db
      .select({ reason: removedPhoto.reason })
      .from(removedPhoto)
      .where(and(eq(removedPhoto.userId, userId), isNull(removedPhoto.seenAt)))
      .orderBy(asc(removedPhoto.removedAt));
    if (hidden.length === 0 && !photo && unseen.length === 0) return null;
    const reasons = [hidden.length > 0 && measure?.hiddenReason, photo && measure?.photoReason];
    return {
      hidden,
      photo,
      reasons: [...new Set(reasons.filter((one) => typeof one === 'string'))],
      gallery: [...new Set(unseen.map((one) => one.reason))],
    };
  }

  removedPrints(userId: string): Promise<string[]> {
    return removedPrints(this.db, userId);
  }

  setPhoto(userId: string, key: string, removed: readonly string[]) {
    return this.swapPhoto(userId, key, (tx) => removedSince(tx, userId, removed));
  }

  async clearPhoto(userId: string) {
    const changed = await this.swapPhoto(userId, null, async () => false);
    return changed === 'LOOK_AGAIN' ? null : changed;
  }

  private async swapPhoto(
    userId: string,
    key: string | null,
    isOld: (tx: Pick<Database, 'select'>) => Promise<boolean>,
  ): Promise<{ previous: string | null } | 'LOOK_AGAIN' | null> {
    return this.db.transaction(async (tx) => {
      // Locked so that two uploads at once cannot both miss the other's file.
      const [row] = await tx
        .select({ previous: profile.photoKey })
        .from(profile)
        .where(eq(profile.userId, userId))
        .for('update');
      if (!row) return null;
      if (await isOld(tx)) return 'LOOK_AGAIN';
      await tx
        .update(profile)
        .set({ photoKey: key, updatedAt: sql`now()` })
        .where(eq(profile.userId, userId));
      return row;
    });
  }
}
