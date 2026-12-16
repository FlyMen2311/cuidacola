import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../src/database/migrate.js';
import { migrateUpTo } from './migrate-up-to.js';

describe('adding the reports of profiles to those of reviews and answers', () => {
  let database: StartedPostgreSqlContainer;
  let sql: pg.Client;
  const everything = async () => ({
    reports: (await sql.query('select * from text_report order by id')).rows,
    decisions: (await sql.query('select * from text_decision order by id')).rows,
  });
  let before: Awaited<ReturnType<typeof everything>>;

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    sql = new pg.Client({ connectionString: database.getConnectionUri() });
    await sql.connect();
    await migrateUpTo(sql, '0030_text_reports');
    await sql.query(`
      insert into "user" (id, name, email) values ('ana', 'Ana', 'ana@example.com'), ('vera', 'Vera', 'vera@example.com');
      insert into booking (id, owner_id, sitter_id, status, service, from_date, to_date, pets, unit_cents, total_cents)
        values ('b', 'ana', 'vera', 'accepted', 'walks', '2026-12-01', '2026-12-01', '[]', 950, 950);
      insert into review (id, booking_id, author_id, subject_id, direction, rating, comment)
        values ('r', 'b', 'ana', 'vera', 'owner_to_sitter', 3, 'Tarde');
      insert into review_reply (id, review_id, author_id, body) values ('a', 'r', 'vera', 'Hubo un atasco');
      insert into text_report (id, reply_id, reporter_id, reason, status) values ('1', 'a', 'ana', 'offensive', 'resolved');
      insert into text_report (id, review_id, name, email, reason, details)
        values ('2', 'r', 'Eva', 'eva@example.com', 'other', 'Habla de mi');
      insert into text_decision (id, target, target_id, decided_by, outcome, reason, cause, rating)
        values ('d', 'review', 'r', 'leo', 'withdrawn', 'No habla de este cuidado.', 'not_this_care', 3);
    `);
    before = await everything();
    await runMigrations(database.getConnectionUri());
  });

  afterAll(async () => {
    await sql?.end();
    await database?.stop();
  });

  const report = (columns: string, values: string) =>
    sql.query(
      `insert into text_report (id, reason, ${columns}) values (gen_random_uuid(), 'other', ${values})`,
    );

  it('leaves what there was untouched', async () => {
    const after = await everything();
    expect(after.decisions).toEqual(before.decisions);
    expect(after.reports).toEqual(
      before.reports.map((one) => ({ ...one, sitter_id: null, copy_id: null })),
    );
    await expect(sql.query('delete from text_decision')).rejects.toThrow(/append-only/);
  });

  it('takes a report about one thing: an answer, a review or a profile', async () => {
    await expect(report('sitter_id, review_id, reporter_id', "'vera', 'r', 'ana'")).rejects.toThrow(
      /one_text/,
    );
    await expect(report('reporter_id', "'ana'")).rejects.toThrow(/one_text/);
  });

  it('takes one open report of a profile per person, and another once it is decided', async () => {
    const account = () => report('sitter_id, reporter_id', "'vera', 'ana'");
    const visitor = () => report('sitter_id, name, email', "'vera', 'Eva', 'eva@example.com'");
    await account();
    await visitor();
    await expect(account()).rejects.toThrow(/unique/);
    await expect(visitor()).rejects.toThrow(/unique/);
    await sql.query("update text_report set status = 'resolved' where sitter_id = 'vera'");
    await account();
    await visitor();
  });

  it('keeps the report when its copy of the profile is erased, and has copies only of profiles', async () => {
    await sql.query(`
      insert into profile_copy (id, sitter_id, first_name, last_initial, city, description, photo_key)
        values ('c', 'vera', 'Vera', 'G', 'Valencia', 'Cuido perros', 'evidence/x.webp')`);
    await report('sitter_id, copy_id, name, email', "'vera', 'c', 'Leo', 'leo@example.com'");
    await expect(
      report('review_id, copy_id, name, email', "'r', 'c', 'Leo', 'leo@example.com'"),
    ).rejects.toThrow(/copy/);
    await sql.query("delete from profile_copy where id = 'c'");
    const { rows } = await sql.query(
      "select sitter_id, copy_id from text_report where email = 'leo@example.com'",
    );
    expect(rows).toEqual([{ sitter_id: 'vera', copy_id: null }]);
  });

  it('never has half a measure: what, who, when and why go together', async () => {
    const measure = (columns: string, values: string) =>
      sql.query(`insert into profile_measure (user_id, ${columns}) values ('vera', ${values})`);
    await expect(measure('hidden_name', "'Vera G'")).rejects.toThrow(/hidden/);
    await expect(
      measure('hidden_by, hidden_at, hidden_reason', "'leo', now(), 'Un motivo'"),
    ).rejects.toThrow(/hidden/);
    await expect(measure('photo_hash', "'abc'")).rejects.toThrow(/photo/);
    await measure(
      'hidden_description, hidden_by, hidden_at, hidden_reason, photo_hash, photo_by, photo_at, photo_reason',
      "'Cuido perros', 'leo', now(), 'Un motivo', 'abc', 'leo', now(), 'Otro motivo'",
    );
  });

  it('erases reports, copies and measures with the account of the sitter', async () => {
    await sql.query(
      "insert into profile_copy (id, sitter_id, first_name, last_initial, city, description) values ('e', 'vera', 'Vera', 'G', 'Valencia', 'Cuido perros')",
    );
    await sql.query("delete from booking where id = 'b'");
    await sql.query('delete from "user" where id = \'vera\'');
    for (const table of ['text_report', 'profile_copy', 'profile_measure']) {
      expect((await sql.query(`select 1 from ${table}`)).rowCount, table).toBe(0);
    }
    expect((await everything()).decisions).toEqual(before.decisions);
  });
});
