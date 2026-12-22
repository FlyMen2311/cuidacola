import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../src/database/migrate.js';

/** PostgreSQL does not index a foreign key by itself: without one, a deletion reads the whole table. */
describe('foreign keys', () => {
  let database: StartedPostgreSqlContainer;
  let sql: pg.Client;

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    await runMigrations(database.getConnectionUri());
    sql = new pg.Client({ connectionString: database.getConnectionUri() });
    await sql.connect();
  });

  afterAll(async () => {
    await sql?.end();
    await database?.stop();
  });

  it('all have an index that starts with their column', async () => {
    const { rows } = await sql.query(`
      select c.conrelid::regclass::text || '.' || a.attname as missing
      from pg_constraint c
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
      where c.contype = 'f' and not exists (
        select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1]
      )
      order by 1`);
    expect(rows).toEqual([]);
  });
});
