import { and, eq, isNotNull } from 'drizzle-orm';
import type { Database } from './database.module.js';
import { profileMeasure, removedPhoto } from './schema.js';

/**
 * The fingerprints of all that the team removed from this person, of their profile or of their gallery.
 * None of them is accepted again, in either place (spec 018, FR-009; spec 019, FR-012).
 */
export async function removedPrints(
  db: Pick<Database, 'select'>,
  userId: string,
): Promise<string[]> {
  const [ofGallery, ofProfile] = await Promise.all([
    db
      .select({ print: removedPhoto.photoHash })
      .from(removedPhoto)
      .where(eq(removedPhoto.userId, userId)),
    db
      .select({ print: profileMeasure.photoHash })
      .from(profileMeasure)
      .where(and(eq(profileMeasure.userId, userId), isNotNull(profileMeasure.photoHash))),
  ]);
  return [...ofGallery, ...ofProfile].flatMap(({ print }) => print ?? []);
}

/**
 * Whether the team removed something since those fingerprints were read. Asked while holding the profile,
 * as whoever removes a photo does: one that was being uploaded meanwhile has to be looked at again.
 */
export async function removedSince(
  db: Pick<Database, 'select'>,
  userId: string,
  seen: readonly string[],
): Promise<boolean> {
  return (await removedPrints(db, userId)).some((print) => !seen.includes(print));
}
