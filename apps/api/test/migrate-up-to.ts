import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type pg from 'pg';
import { migrationsFolder } from '../src/database/migrate.js';

/** Leaves the database as it was right after that migration, to see what the next ones do to its data. */
export async function migrateUpTo(client: pg.Client, tag: string): Promise<void> {
  const folder = mkdtempSync(join(tmpdir(), 'migrations-'));
  try {
    cpSync(migrationsFolder, folder, { recursive: true });
    const journal = join(folder, 'meta/_journal.json');
    const all = JSON.parse(readFileSync(journal, 'utf8'));
    const last = all.entries.findIndex((one: { tag: string }) => one.tag === tag);
    if (last < 0) throw new Error(`There is no migration ${tag}`);
    writeFileSync(journal, JSON.stringify({ ...all, entries: all.entries.slice(0, last + 1) }));
    await migrate(drizzle(client), { migrationsFolder: folder });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
