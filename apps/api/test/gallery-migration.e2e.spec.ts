import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../src/database/migrate.js';
import { migrateUpTo } from './migrate-up-to.js';

describe('adding the gallery to the profiles of sitters', () => {
  let database: StartedPostgreSqlContainer;
  let sql: pg.Client;
  const TABLES = ['profile', 'profile_copy', 'profile_measure', 'text_report', 'text_decision'];
  const everything = async () => {
    const found: Record<string, unknown[]> = {};
    for (const table of TABLES) found[table] = (await sql.query(`select * from ${table}`)).rows;
    return found;
  };
  let before: Awaited<ReturnType<typeof everything>>;

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    sql = new pg.Client({ connectionString: database.getConnectionUri() });
    await sql.connect();
    await migrateUpTo(sql, '0031_profile_reports');
    await sql.query(`
      insert into "user" (id, name, email) values ('ana', 'Ana', 'ana@example.com'), ('vera', 'Vera', 'vera@example.com');
      insert into profile (user_id, first_name, last_name, postal_code, city, photo_key)
        values ('vera', 'Vera', 'Soler', '46006', 'Valencia', 'cara.webp');
      insert into profile_copy (id, sitter_id, first_name, last_initial, city, description, photo_key)
        values ('c', 'vera', 'Vera', 'S', 'Valencia', 'Cuido perros', 'reported/otra.webp');
      insert into profile_measure (user_id, photo_hash, photo_by, photo_at, photo_reason)
        values ('vera', 'huella', 'leo', now(), 'La foto es de otra persona.');
      insert into text_report (id, sitter_id, copy_id, reporter_id, reason, status)
        values ('1', 'vera', 'c', 'ana', 'impersonation', 'resolved');
      insert into text_decision (id, target, target_id, decided_by, outcome, reason)
        values ('d', 'profile', 'vera', 'leo', 'photo_removed', 'La foto es de otra persona.');
    `);
    before = await everything();
    await runMigrations(database.getConnectionUri());
  });

  afterAll(async () => {
    await sql?.end();
    await database?.stop();
  });

  const add = (id: string, size = '1600, 1200') =>
    sql.query(
      `insert into gallery_photo (id, user_id, position, photo_key, width, height)
       values ($1, 'vera', 0, $1 || '.webp', ${size})`,
      [id],
    );

  it('leaves what there was untouched', async () => {
    for (const table of TABLES) expect(before[table]).toHaveLength(1);
    expect(await everything()).toEqual(before);
    await expect(sql.query('delete from text_decision')).rejects.toThrow(/append-only/);
  });

  it('keeps the record of a removed photo of the gallery', async () => {
    await sql.query(`insert into text_decision (id, target, target_id, decided_by, outcome, reason)
      values ('g', 'profile', 'vera', 'leo', 'gallery_removed', 'Se ve la cara de un menor.')`);
    await expect(sql.query("delete from text_decision where id = 'g'")).rejects.toThrow(
      /append-only/,
    );
  });

  it('never points two photos at the same file, and knows how big each one is', async () => {
    await add('patio');
    await expect(
      sql.query(`insert into gallery_photo (id, user_id, position, photo_key, width, height)
        values ('otra', 'ana', 0, 'patio.webp', 1, 1)`),
    ).rejects.toThrow(/unique/);
    await expect(add('salon', '0, 1200')).rejects.toThrow(/gallery_photo_size/);
  });

  it('goes away with the account, also what was copied of it', async () => {
    await sql.query(`
      insert into profile_copy_photo (copy_id, position, photo_key) values ('c', 0, 'reported/patio.webp');
      insert into removed_photo (user_id, photo_hash, reason, removed_by) values ('vera', 'h', 'No es suya.', 'leo');
      delete from "user" where id = 'vera';
    `);
    for (const table of ['gallery_photo', 'profile_copy_photo', 'removed_photo']) {
      expect((await sql.query(`select * from ${table}`)).rows).toEqual([]);
    }
  });
});
