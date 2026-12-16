import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { migrationsFolder, runMigrations } from '../src/database/migrate.js';

/** The last migration where answers had tables of reports and decisions of their own (spec 016). */
const BEFORE = '0028_reply_reports';

describe('moving the reports of answers to the tables they share with reviews', () => {
  let database: StartedPostgreSqlContainer;
  let sql: pg.Client;
  const folder = mkdtempSync(join(tmpdir(), 'migrations-'));

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    sql = new pg.Client({ connectionString: database.getConnectionUri() });
    await sql.connect();

    cpSync(migrationsFolder, folder, { recursive: true });
    const journal = join(folder, 'meta/_journal.json');
    const all = JSON.parse(readFileSync(journal, 'utf8'));
    const last = all.entries.findIndex((one: { tag: string }) => one.tag === BEFORE);
    writeFileSync(journal, JSON.stringify({ ...all, entries: all.entries.slice(0, last + 1) }));
    await migrate(drizzle(sql), { migrationsFolder: folder });

    await sql.query(`
      insert into "user" (id, name, email) values ('ana', 'Ana', 'ana@example.com'), ('vera', 'Vera', 'vera@example.com');
      insert into booking (id, owner_id, sitter_id, status, service, from_date, to_date, pets, unit_cents, total_cents)
        values ('b', 'ana', 'vera', 'accepted', 'walks', '2026-12-01', '2026-12-01', '[]', 950, 950);
      insert into review (id, booking_id, author_id, subject_id, direction, rating, comment)
        values ('r', 'b', 'ana', 'vera', 'owner_to_sitter', 3, 'Tarde');
      insert into review_reply (id, review_id, author_id, body) values ('a', 'r', 'vera', 'Hubo un atasco');
      insert into reply_report (id, reply_id, reporter_id, reason, status) values ('1', 'a', 'ana', 'offensive', 'resolved');
      insert into reply_report (id, reply_id, name, email, reason, details)
        values ('2', 'a', 'Eva', 'eva@example.com', 'other', 'Habla de mi');
      insert into reply_decision (id, reply_id, decided_by, outcome, reason, decided_at)
        values ('d', 'a', 'leo', 'kept', 'Solo es una disculpa.', '2026-12-10T10:00:00Z');
    `);
    await runMigrations(database.getConnectionUri());
  });

  afterAll(async () => {
    await sql?.end();
    await database?.stop();
    rmSync(folder, { recursive: true, force: true });
  });

  it('keeps every report as it was', async () => {
    const { rows } = await sql.query('select * from text_report order by id');
    expect(rows).toMatchObject([
      { id: '1', reply_id: 'a', review_id: null, reporter_id: 'ana', status: 'resolved' },
      { id: '2', reply_id: 'a', name: 'Eva', email: 'eva@example.com', details: 'Habla de mi' },
    ]);
  });

  it('keeps every decision, about an answer, and still lets nobody change them', async () => {
    const { rows } = await sql.query('select * from text_decision');
    expect(rows).toMatchObject([
      { id: 'd', target: 'reply', target_id: 'a', decided_by: 'leo', outcome: 'kept', cause: null },
    ]);
    expect(rows[0].decided_at.toISOString()).toBe('2026-12-10T10:00:00.000Z');
    for (const change of [
      "update text_decision set reason = 'otra'",
      'delete from text_decision',
      'truncate text_decision',
    ]) {
      await expect(sql.query(change)).rejects.toThrow(/append-only/);
    }
  });

  it('takes a report about one text, an answer or a review, once per person', async () => {
    const report = (columns: string, values: string) =>
      sql.query(
        `insert into text_report (id, reason, ${columns}) values (gen_random_uuid(), 'spam', ${values})`,
      );
    await report('review_id, reporter_id', "'r', 'vera'");
    await expect(report('review_id, reporter_id', "'r', 'vera'")).rejects.toThrow(/unique/);
    await report('review_id, name, email', "'r', 'Eva', 'eva@example.com'");
    await expect(report('review_id, name, email', "'r', 'Eva', 'eva@example.com'")).rejects.toThrow(
      /unique/,
    );
    await expect(report('reply_id, reporter_id', "'a', 'ana'")).rejects.toThrow(/unique/);
    await expect(report('reporter_id', "'vera'")).rejects.toThrow(/one_text/);
    await expect(report('review_id, reply_id, reporter_id', "'r', 'a', 'vera'")).rejects.toThrow(
      /one_text/,
    );
  });

  it('says what a decision is about, and needs a cause only to withdraw a review', async () => {
    const decide = (target: string, outcome: string, cause: string | null) =>
      sql.query(
        `insert into text_decision (id, target, target_id, decided_by, outcome, reason, cause)
         values (gen_random_uuid(), $1, 'r', 'leo', $2, 'Un motivo cualquiera.', $3)`,
        [target, outcome, cause],
      );
    await decide('review', 'withdrawn', 'fake');
    await decide('review', 'comment_hidden', null);
    await expect(decide('review', 'withdrawn', null)).rejects.toThrow(/cause/);
    await expect(decide('review', 'kept', 'fake')).rejects.toThrow(/cause/);
  });

  it('takes the reports of a review away with it', async () => {
    await sql.query("delete from review where id = 'r'");
    expect((await sql.query('select 1 from text_report')).rowCount).toBe(0);
    // What was decided stays, whatever happens to the text.
    expect((await sql.query("select 1 from text_decision where target_id = 'a'")).rowCount).toBe(1);
  });
});
