import { is } from 'drizzle-orm';
import { getTableConfig, PgTable } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import * as schema from '../../../database/schema.js';
import { PHOTO_COLUMNS } from './drizzle-recorded-photos.js';

/** Columns that look like a file and are not one of the store. Each says why. */
const NOT_FILES = [
  'user.image', // Better Auth's own, always empty: the photo is that of the profile.
  'rate_limit.key', // Who asks, for the limits.
  'api_rate_limit.key',
  'removed_photo.photo_hash', // What tells a removed photo, not where it is.
  'profile_measure.photo_hash',
  'profile_measure.photo_by',
  'profile_measure.photo_at',
  'profile_measure.photo_reason',
];

const name = (table: PgTable, column: string) => `${getTableConfig(table).name}.${column}`;

describe('the columns that point at files of the store', () => {
  it('are all known, so the sweep never takes a file in use for a forgotten one', () => {
    const looksLikeAFile = (Object.values(schema) as unknown[])
      .filter((value): value is PgTable => is(value, PgTable))
      .flatMap((table) => getTableConfig(table).columns.map((column) => name(table, column.name)))
      .filter((column) => /(^|_)key$|photo|image|picture|file/.test(column.split('.')[1] ?? ''));
    const known = [
      ...PHOTO_COLUMNS.map(({ table, column }) => name(table, column.name)),
      ...NOT_FILES,
    ];
    expect(looksLikeAFile.sort()).toEqual(known.sort());
  });
});
