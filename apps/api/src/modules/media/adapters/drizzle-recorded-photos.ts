import { Inject, Injectable } from '@nestjs/common';
import { isNotNull } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import { DATABASE, type Database } from '../../../database/database.module.js';
import {
  disputePhoto,
  galleryPhoto,
  pet,
  profile,
  profileCopy,
  profileCopyPhoto,
} from '../../../database/schema.js';
import { RecordedPhotos } from '../application/recorded-photos.port.js';
import { galleryFiles } from '../domain/photo.js';

/**
 * Every column that holds the key of a file of the store, and what files each key stands for. A new
 * one must be added here, or the sweep would take its files for forgotten: a test reads the schema to
 * make sure.
 */
export const PHOTO_COLUMNS: {
  table: PgTable;
  column: PgColumn;
  files: (key: string) => string[];
}[] = [
  { table: profile, column: profile.photoKey, files: (key) => [key] },
  { table: pet, column: pet.photoKey, files: (key) => [key] },
  { table: galleryPhoto, column: galleryPhoto.photoKey, files: galleryFiles },
  // The copies of what a reported profile showed, already under `reported/`.
  { table: profileCopy, column: profileCopy.photoKey, files: (key) => [key] },
  { table: profileCopyPhoto, column: profileCopyPhoto.photoKey, files: (key) => [key] },
  // Already under `evidence/`.
  { table: disputePhoto, column: disputePhoto.key, files: (key) => [key] },
];

@Injectable()
export class DrizzleRecordedPhotos extends RecordedPhotos {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async keys(): Promise<Set<string>> {
    const found = new Set<string>();
    for (const { table, column, files } of PHOTO_COLUMNS) {
      const rows = await this.db.select({ key: column }).from(table).where(isNotNull(column));
      for (const { key } of rows) for (const file of files(key as string)) found.add(file);
    }
    return found;
  }
}
