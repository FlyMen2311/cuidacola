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
