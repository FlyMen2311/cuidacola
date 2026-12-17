import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { switchedOn } from '../../../database/profile-visibility.js';
import { removedPrints, removedSince } from '../../../database/removed-photos.js';
import { galleryPhoto, profile, user } from '../../../database/schema.js';
import {
  type AddRefusal,
  type ArrangeRefusal,
  GalleryRepository,
} from '../application/gallery-repository.port.js';
import { type Arranged, arrange, type GalleryPhoto, hasRoom } from '../domain/gallery.js';

type Reader = Pick<Database, 'select'>;

/** In order. Also for the public profile, which shows the same photos. */
export function galleryOf(db: Reader, userId: string): Promise<GalleryPhoto[]> {
  return db
    .select({
      id: galleryPhoto.id,
      photoKey: galleryPhoto.photoKey,
      width: galleryPhoto.width,
      height: galleryPhoto.height,
      caption: galleryPhoto.caption,
    })
    .from(galleryPhoto)
    .where(eq(galleryPhoto.userId, userId))
    .orderBy(asc(galleryPhoto.position), asc(galleryPhoto.id));
}

/** The main photo of each person of a query, to join it `lateral`: one row at most, so it repeats nobody. */
export const mainPhotoOf = (db: Reader, userId: typeof profile.userId) =>
  db
    .select({
      photoKey: galleryPhoto.photoKey,
      width: galleryPhoto.width,
      height: galleryPhoto.height,
    })
    .from(galleryPhoto)
    .where(eq(galleryPhoto.userId, userId))
    .orderBy(asc(galleryPhoto.position), asc(galleryPhoto.id))
    .limit(1)
    .as('main_photo');

async function refusalOf(db: Reader, userId: string): Promise<AddRefusal | null> {
  const [found] = await db
    .select({ enabled: switchedOn })
    .from(profile)
    .where(eq(profile.userId, userId));
  if (!found?.enabled) return 'SITTER_MODE_OFF';
  return hasRoom((await galleryOf(db, userId)).length) ? null : 'GALLERY_FULL';
}

/** Whoever changes a gallery waits here for the one before. */
const lock = (tx: Reader, userId: string) =>
  tx.select({ id: profile.userId }).from(profile).where(eq(profile.userId, userId)).for('update');

@Injectable()
export class DrizzleGalleryRepository extends GalleryRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  list(userId: string): Promise<GalleryPhoto[]> {
    return galleryOf(this.db, userId);
  }

  refusal(userId: string): Promise<AddRefusal | null> {
    return refusalOf(this.db, userId);
  }

  async add(userId: string, photo: GalleryPhoto, removed: readonly string[]) {
    return this.db.transaction(async (tx) => {
      // The account first, as whoever decides about the profile or erases the account does: the new row
      // needs it, and asking for it while holding the profile would leave the two waiting for each other.
      await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for('key share');
      await lock(tx, userId);
      const refused = await refusalOf(tx, userId);
      if (refused) return refused;
      if (await removedSince(tx, userId, removed)) return 'LOOK_AGAIN';
      const last = sql<number>`(select coalesce(max(position), -1) + 1 from gallery_photo where user_id = ${userId})`;
      await tx.insert(galleryPhoto).values({ ...photo, userId, position: last });
      return null;
    });
  }

  async arrange(userId: string, asked: readonly Arranged[]): Promise<ArrangeRefusal | null> {
    return this.db.transaction(async (tx) => {
      await lock(tx, userId);
      const there = await galleryOf(tx, userId);
      const photos = arrange(
        there.map((one) => one.id),
        asked,
      );
      if (typeof photos === 'string') return photos;
      for (const [position, { id, caption }] of photos.entries()) {
        await tx
          .update(galleryPhoto)
          .set({ position, caption })
          .where(and(eq(galleryPhoto.id, id), eq(galleryPhoto.userId, userId)));
      }
      return null;
    });
  }

  async remove(userId: string, id: string): Promise<string | null> {
    return this.db.transaction(async (tx) => {
      await lock(tx, userId);
      const [gone] = await tx
        .delete(galleryPhoto)
        .where(and(eq(galleryPhoto.id, id), eq(galleryPhoto.userId, userId)))
        .returning({ photoKey: galleryPhoto.photoKey });
      return gone?.photoKey ?? null;
    });
  }

  removedPrints(userId: string): Promise<string[]> {
    return removedPrints(this.db, userId);
  }
}
