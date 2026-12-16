import { type AnyColumn, and, eq, not, type SQL, sql } from 'drizzle-orm';
import type { Database } from './database.module.js';
import { profile } from './schema.js';
import { suspendedNow } from './suspension.js';

/** The same spaces as `\s` in the rules: those of PostgreSQL leave out the ones that do not break. */
const SPACES = String.raw`[\s   -     　﻿]+`;
const plain = (text: SQL) => sql`lower(regexp_replace(${text}, ${SPACES}::text, '', 'g'))`;

/**
 * Whether the profile of `userId` is hidden right now: the name or the presentation still says what it
 * said when the team hid it. Says in SQL what `hiddenParts` says in the rules (spec 018, FR-009).
 */
export const hiddenNow = (userId: AnyColumn): SQL<boolean> =>
  sql<boolean>`exists (
    select 1 from profile_measure measure
    join profile shown on shown.user_id = measure.user_id
    left join sitter_offer offered on offered.user_id = measure.user_id
    where measure.user_id = ${userId}
      and (
        ${plain(sql`measure.hidden_name`)} =
          ${plain(sql`shown.first_name || left(shown.last_name, 1)`)}
        or ${plain(sql`measure.hidden_description`)} = ${plain(sql`offered.description`)}
      )
  )`;

/** Who can work as a sitter: the mode is on, and a suspension wins over it whatever it says (spec 011). */
export const switchedOn: SQL<boolean> = sql<boolean>`(${profile.sitterEnabled} and not ${suspendedNow(profile.userId)})`;

/**
 * Who is seen as a sitter by anyone. Someone hidden is still switched on: they correct their profile and
 * accept the requests they had, but nobody else finds them (FR-007, FR-008).
 */
export const seenAsSitter = and(
  eq(profile.sitterEnabled, true),
  not(suspendedNow(profile.userId)),
  not(hiddenNow(profile.userId)),
) as SQL<boolean>;

export async function isHidden(db: Pick<Database, 'select'>, userId: string): Promise<boolean> {
  const found = await db
    .select({ id: profile.userId })
    .from(profile)
    .where(and(eq(profile.userId, userId), hiddenNow(profile.userId)));
  return found.length > 0;
}
