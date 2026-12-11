import { Inject, Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { profile, sitterOffer } from '../../../database/schema.js';
import { type Sitter, SitterRepository } from '../application/sitter-repository.port.js';
import type { SitterOffer } from '../domain/sitter-offer.js';
import { toOffer, toRow } from './offer-row.js';

@Injectable()
export class DrizzleSitterRepository extends SitterRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async find(userId: string): Promise<Sitter | null> {
    const [row] = await this.db
      .select({
        id: profile.userId,
        firstName: profile.firstName,
        lastName: profile.lastName,
        city: profile.city,
        photoKey: profile.photoKey,
        enabled: profile.sitterEnabled,
        offer: sitterOffer,
      })
      .from(profile)
      .leftJoin(sitterOffer, eq(sitterOffer.userId, profile.userId))
      .where(eq(profile.userId, userId));
    return row ? { ...row, offer: row.offer && toOffer(row.offer) } : null;
  }

  async save(userId: string, offer: SitterOffer): Promise<void> {
    const values = toRow(offer);
    await this.db
      .insert(sitterOffer)
      .values({ userId, ...values })
      .onConflictDoUpdate({
        target: sitterOffer.userId,
        set: { ...values, updatedAt: sql`now()` },
      });
  }
}
