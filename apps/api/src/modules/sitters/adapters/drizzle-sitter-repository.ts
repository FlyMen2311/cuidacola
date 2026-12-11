import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, isNotNull, lte, type SQL, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { postalArea, profile, sitterOffer } from '../../../database/schema.js';
import { type Sitter, SitterRepository } from '../application/sitter-repository.port.js';
import type { Service, SitterOffer } from '../domain/sitter-offer.js';
import type { Found, SitterSearch } from '../domain/sitter-search.js';
import { toOffer, toRow } from './offer-row.js';

const priceColumn: Record<Service, typeof sitterOffer.boardingCents> = {
  boarding: sitterOffer.boardingCents,
  visits: sitterOffer.visitCents,
  walks: sitterOffer.walkCents,
} as never;

function matching({ service, pet, dogSize, maxPriceCents }: SitterSearch): SQL[] {
  const wanted: SQL[] = [];
  if (service) wanted.push(isNotNull(priceColumn[service]));
  if (service && maxPriceCents !== undefined) {
    wanted.push(lte(priceColumn[service], maxPriceCents));
  }
  if (pet) wanted.push(sql`${pet} = any(${sitterOffer.pets})`);
  if (pet === 'dog' && dogSize) wanted.push(sql`${dogSize} = any(${sitterOffer.dogSizes})`);
  return wanted;
}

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

  async search(search: SitterSearch, limit: number, offset: number): Promise<Found[] | null> {
    const [origin] = await this.db
      .select({ location: postalArea.location })
      .from(postalArea)
      .where(eq(postalArea.code, search.postalCode));
    if (!origin) return null;

    const here = sql`${origin.location}::geography`;
    const meters = sql<number>`ST_Distance(${postalArea.location}, ${here})`.mapWith(Number);
    const rows = await this.db
      .select({
        id: profile.userId,
        firstName: profile.firstName,
        lastName: profile.lastName,
        city: profile.city,
        photoKey: profile.photoKey,
        meters,
        offer: sitterOffer,
      })
      .from(postalArea)
      .innerJoin(profile, eq(profile.postalCode, postalArea.code))
      .innerJoin(sitterOffer, eq(sitterOffer.userId, profile.userId))
      .where(
        and(
          sql`ST_DWithin(${postalArea.location}, ${here}, ${search.radiusKm * 1000})`,
          eq(profile.sitterEnabled, true),
          isNotNull(profile.photoKey),
          ...matching(search),
        ),
      )
      // The id last, so that pages never repeat or skip anyone.
      .orderBy(asc(meters), desc(sitterOffer.updatedAt), asc(profile.userId))
      .limit(limit)
      .offset(offset);

    return rows.map(({ offer, photoKey, ...row }) => {
      const { prices, pets } = toOffer(offer);
      return { ...row, photoKey: photoKey as string, prices, pets };
    });
  }
}
