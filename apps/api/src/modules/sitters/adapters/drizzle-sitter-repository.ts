import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, gt, isNotNull, lte, or, type SQL, sql, sum } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { seenAsSitter, switchedOn } from '../../../database/profile-visibility.js';
import { madridToday, visibleReview } from '../../../database/review-visibility.js';
import { booking, postalArea, profile, review, sitterOffer } from '../../../database/schema.js';
import { RECORD_DAYS, SITTER_PENALTY } from '../../bookings/domain/cancellation.js';
import { galleryOf, mainPhotoOf } from '../../gallery/adapters/drizzle-gallery-repository.js';
import { PRIOR_MEAN, PRIOR_WEIGHT, ratingOf } from '../../reviews/domain/review.js';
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
        enabled: switchedOn,
        visible: sql<boolean>`(${seenAsSitter})`,
        offer: sitterOffer,
      })
      .from(profile)
      .leftJoin(sitterOffer, eq(sitterOffer.userId, profile.userId))
      .where(eq(profile.userId, userId));
    return row ? { ...row, offer: row.offer && toOffer(row.offer) } : null;
  }

  async postalCodeOf(userId: string): Promise<string | null> {
    const [row] = await this.db
      .select({ postalCode: profile.postalCode })
      .from(profile)
      .where(eq(profile.userId, userId));
    return row?.postalCode ?? null;
  }

  async cancellations(userId: string) {
    const [row] = await this.db
      .select({
        accepted: count(),
        cancelled: sql<number>`count(*) filter (where ${booking.status} = 'cancelled')`.mapWith(
          Number,
        ),
      })
      .from(booking)
      .where(
        and(
          eq(booking.sitterId, userId),
          gt(booking.fromDate, sql`${madridToday} - ${RECORD_DAYS}::int`),
          or(
            eq(booking.status, 'accepted'),
            and(eq(booking.status, 'cancelled'), eq(booking.cancelledBy, 'sitter')),
          ),
        ),
      );
    return { accepted: row?.accepted ?? 0, cancelled: row?.cancelled ?? 0 };
  }

  gallery(userId: string) {
    return galleryOf(this.db, userId);
  }

  async listPublic(limit: number) {
    // The same rule as the public page: they are seen and there is an offer to show.
    return this.db
      .select({ id: profile.userId, updatedAt: sitterOffer.updatedAt })
      .from(profile)
      .innerJoin(sitterOffer, eq(sitterOffer.userId, profile.userId))
      .where(seenAsSitter)
      .orderBy(desc(sitterOffer.updatedAt), asc(profile.userId))
      .limit(limit);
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
    let here: SQL;
    if ('postalCode' in search.origin) {
      const [origin] = await this.db
        .select({ location: postalArea.location })
        .from(postalArea)
        .where(eq(postalArea.code, search.origin.postalCode));
      if (!origin) return null;
      here = sql`${origin.location}::geography`;
    } else {
      // The point is not kept anywhere: it only shapes this one query (FR-006).
      const { lat, lng } = search.origin;
      here = sql`ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography`;
    }
    const meters = sql<number>`ST_Distance(${postalArea.location}, ${here})`.mapWith(Number);
    // What clients wrote about each sitter, as far as it may be seen already. Asked sitter by sitter, by the
    // index: as one list for all, the server compared every sitter with every rating.
    const ratings = this.db
      .select({
        n: count().as('review_count'),
        total: sum(review.rating).as('review_total'),
      })
      .from(review)
      .innerJoin(booking, eq(booking.id, review.bookingId))
      .where(
        and(
          eq(review.subjectId, profile.userId),
          eq(review.direction, 'owner_to_sitter'),
          visibleReview,
        ),
      )
      .as('ratings');
    const n = sql<number>`coalesce(${ratings.n}, 0)`;
    const total = sql<number>`coalesce(${ratings.total}, 0)`;
    // The mean pulled towards the prior (see `smoothed`), minus a star for every 10 km.
    // Written into the query as numbers: as parameters, the server would take them for integers.
    const prior = sql.raw((PRIOR_MEAN * PRIOR_WEIGHT).toFixed(4));
    const weight = sql.raw(String(PRIOR_WEIGHT));
    const smoothed = sql<number>`((${prior} + ${total}) / (${weight} + ${n}))::float8`;
    // Three cancellations by the sitter in the last 90 days put them behind the rest, unless the person
    // asked for plain distance. Numbers go in as text of the query: as parameters they would be taken as text.
    const behind = sql<number>`(select count(*) >= ${sql.raw(String(SITTER_PENALTY.cancellations))}
      from ${booking} b
      where b.sitter_id = ${profile.userId} and b.status = 'cancelled' and b.cancelled_by = 'sitter'
        and b.cancelled_on > ${madridToday} - ${sql.raw(String(SITTER_PENALTY.days))})::int`;
    const order = {
      best: [asc(behind), desc(sql`${smoothed} - ${meters} / 10000`)],
      rating: [asc(behind), desc(smoothed), asc(meters)],
      distance: [asc(meters)],
    }[search.sort];
    const home = mainPhotoOf(this.db, profile.userId);
    const rows = await this.db
      .select({
        id: profile.userId,
        firstName: profile.firstName,
        lastName: profile.lastName,
        city: profile.city,
        photoKey: profile.photoKey,
        home: { photoKey: home.photoKey, width: home.width, height: home.height },
        meters,
        postalCode: postalArea.code,
        lat: sql<number>`ST_Y(${postalArea.location}::geometry)`.mapWith(Number),
        lng: sql<number>`ST_X(${postalArea.location}::geometry)`.mapWith(Number),
        reviews: n.mapWith(Number),
        reviewTotal: total.mapWith(Number),
        offer: sitterOffer,
      })
      .from(postalArea)
      .innerJoin(profile, eq(profile.postalCode, postalArea.code))
      .innerJoin(sitterOffer, eq(sitterOffer.userId, profile.userId))
      .leftJoinLateral(ratings, sql`true`)
      .leftJoinLateral(home, sql`true`)
      .where(
        and(
          sql`ST_DWithin(${postalArea.location}, ${here}, ${search.radiusKm * 1000})`,
          seenAsSitter,
          isNotNull(profile.photoKey),
          ...matching(search),
        ),
      )
      // The id last, so that pages never repeat or skip anyone.
      .orderBy(...order, desc(sitterOffer.updatedAt), asc(profile.userId))
      .limit(limit)
      .offset(offset);

    return rows.map(({ offer, photoKey, reviews, reviewTotal, ...row }) => {
      const { prices, pets } = toOffer(offer);
      return {
        ...row,
        photoKey: photoKey as string,
        prices,
        pets,
        rating: ratingOf(reviews, reviewTotal),
      };
    });
  }

  async rating(userId: string) {
    const [row] = await this.db
      .select({ n: count(), total: sql<string>`coalesce(${sum(review.rating)}, 0)` })
      .from(review)
      .innerJoin(booking, eq(booking.id, review.bookingId))
      .where(
        and(eq(review.subjectId, userId), eq(review.direction, 'owner_to_sitter'), visibleReview),
      );
    return ratingOf(row?.n ?? 0, Number(row?.total ?? 0));
  }
}
