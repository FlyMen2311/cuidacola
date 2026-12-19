import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../src/database/migrate.js';
import { migrateUpTo } from './migrate-up-to.js';

/** Spec 022, T001: the ledger of money starts with what the payments that exist already say. */
describe('opening the ledger of money', () => {
  let database: StartedPostgreSqlContainer;
  let sql: pg.Client;
  let before: unknown[];
  const payments = async () =>
    (await sql.query('select * from payment order by booking_id')).rows as unknown[];
  const entries = async (bookingId: string) =>
    (
      await sql.query(
        `select kind, amount_cents, currency, reference, cause, decision_id, corrects
         from ledger_entry where booking_id = $1 order by kind`,
        [bookingId],
      )
    ).rows;

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    sql = new pg.Client({ connectionString: database.getConnectionUri() });
    await sql.connect();
    await migrateUpTo(sql, '0032_gallery');
    // One payment in each state, with the figures `split` and `divide` give: 15 % fee, rounded to the cent.
    await sql.query(`
      insert into "user" (id, name, email) values ('ana', 'Ana', 'ana@example.com'), ('vera', 'Vera', 'vera@example.com');
      insert into booking (id, owner_id, sitter_id, status, service, from_date, to_date, pets, unit_cents, total_cents)
        select id, 'ana', 'vera', 'accepted', 'walks', '2026-12-01', '2026-12-01', '[]', 1001, 1001
        from unnest(array['pending', 'held', 'released', 'refunded', 'partly']) as id;
      insert into payment (booking_id, status, amount_cents, refund_cents, fee_cents, payout_cents, reference) values
        ('pending', 'pending', 1001, 0, 150, 851, 'cs_pending'),
        ('held', 'held', 1001, 0, 150, 851, 'ch_held'),
        ('released', 'released', 1001, 0, 150, 851, 'ch_released'),
        ('refunded', 'refunded', 1001, 1001, 0, 0, 'ch_refunded'),
        ('partly', 'partly_refunded', 1001, 501, 75, 425, 'ch_partly');
    `);
    before = await payments();
    await runMigrations(database.getConnectionUri());
  });

  afterAll(async () => {
    await sql?.end();
    await database?.stop();
  });

  const opening = (kind: string, amount: number, reference: string) => ({
    kind,
    amount_cents: amount,
    currency: 'EUR',
    reference,
    cause: 'opening',
    decision_id: null,
    corrects: null,
  });

  it('leaves the payments as they were', async () => {
    expect(before).toHaveLength(5);
    expect(await payments()).toEqual(before);
  });

  it('writes nothing for a payment that is still pending', async () => {
    expect(await entries('pending')).toEqual([]);
  });

  it('opens each payment with what its state already says', async () => {
    expect(await entries('held')).toEqual([opening('held', 1001, 'ch_held')]);
    expect(await entries('released')).toEqual([
      opening('fee', 150, 'ch_released'),
      opening('held', 1001, 'ch_released'),
      opening('payout', 851, 'ch_released'),
    ]);
    // Nothing of zero is written: all of it went back.
    expect(await entries('refunded')).toEqual([
      opening('held', 1001, 'ch_refunded'),
      opening('refund', 1001, 'ch_refunded'),
    ]);
    expect(await entries('partly')).toEqual([
      opening('fee', 75, 'ch_partly'),
      opening('held', 1001, 'ch_partly'),
      opening('payout', 425, 'ch_partly'),
      opening('refund', 501, 'ch_partly'),
    ]);
  });

  it('balances every closed payment: what was held is what went out', async () => {
    const { rows } = await sql.query(`
      select booking_id,
             sum(amount_cents) filter (where kind = 'held') as held,
             sum(amount_cents) filter (where kind <> 'held') as out
      from ledger_entry where booking_id in ('released', 'refunded', 'partly') group by booking_id`);
    expect(rows).toHaveLength(3);
    for (const row of rows) expect(row.out).toBe(row.held);
  });

  it('refuses to change, erase or empty an entry', async () => {
    await expect(sql.query(`update ledger_entry set amount_cents = 1`)).rejects.toThrow(
      /append-only/,
    );
    await expect(sql.query(`delete from ledger_entry`)).rejects.toThrow(/append-only/);
    await expect(sql.query(`truncate ledger_entry`)).rejects.toThrow(/append-only/);
    expect(await entries('released')).toHaveLength(3);
  });

  it('refuses to delete a booking with a payment, and keeps the entries if it goes anyway (FR-011)', async () => {
    await expect(sql.query(`delete from booking where id = 'held'`)).rejects.toThrow(
      /payment_booking_id_booking_id_fk/,
    );
    expect(await payments()).toHaveLength(5);
    // A booking without a payment still goes.
    await sql.query(`insert into booking (id, owner_id, sitter_id, status, service, from_date, to_date, pets, unit_cents, total_cents)
      values ('free', 'ana', 'vera', 'declined', 'walks', '2026-12-01', '2026-12-01', '[]', 1001, 1001)`);
    await sql.query(`delete from booking where id = 'free'`);
    // Taking the payment away by hand first is the only way, and the ledger stays as it was.
    await sql.query(`delete from payment where booking_id = 'held'`);
    await sql.query(`delete from booking where id = 'held'`);
    expect(await entries('held')).toEqual([opening('held', 1001, 'ch_held')]);
  });

  it('writes each movement of a charge once', async () => {
    const add = (kind: string, cause = 'checkout') =>
      sql.query(
        `insert into ledger_entry (id, booking_id, kind, amount_cents, reference, cause)
         values (gen_random_uuid()::text, 'released', $1, 10, 'ch_released', $2)`,
        [kind, cause],
      );
    await expect(add('payout', 'due')).rejects.toThrow(/ledger_entry_once_idx/);
    const { rows } = await sql.query(
      `insert into ledger_entry (id, booking_id, kind, amount_cents, reference, cause)
       values (gen_random_uuid()::text, 'released', 'payout', 10, 'ch_released', 'due')
       on conflict do nothing returning id`,
    );
    expect(rows).toEqual([]);
  });

  it('only takes whole positive cents in euros, of a known kind and cause', async () => {
    const add = (kind: string, amount: number, currency = 'EUR', cause = 'checkout') =>
      sql.query(
        `insert into ledger_entry (id, booking_id, kind, amount_cents, currency, reference, cause)
         values (gen_random_uuid()::text, 'x', $1, $2, $3, 'ch_x', $4)`,
        [kind, amount, currency, cause],
      );
    await expect(add('held', 0)).rejects.toThrow(/ledger_entry_amount/);
    await expect(add('held', -5)).rejects.toThrow(/ledger_entry_amount/);
    await expect(add('held', 10, 'USD')).rejects.toThrow(/ledger_entry_currency/);
    await expect(add('gift', 10)).rejects.toThrow(/ledger_entry_kind/);
    await expect(add('held', 10, 'EUR', 'whim')).rejects.toThrow(/ledger_entry_cause/);
    await expect(add('correction', 10, 'EUR', 'correction')).rejects.toThrow(
      /ledger_entry_correction/,
    );
  });

  it('corrects an entry with another that names it, once, and keeps the first', async () => {
    const {
      rows: [fee],
    } = await sql.query(`select id from ledger_entry where booking_id = 'partly' and kind = 'fee'`);
    const correct = () =>
      sql.query(
        `insert into ledger_entry (id, booking_id, kind, amount_cents, reference, cause, corrects)
         values (gen_random_uuid()::text, 'partly', 'correction', 75, 'ch_partly', 'correction', $1)`,
        [fee.id],
      );
    await correct();
    await expect(correct()).rejects.toThrow(/ledger_entry_correction_idx/);
    expect((await entries('partly')).map((one) => one.kind)).toEqual([
      'correction',
      'fee',
      'held',
      'payout',
      'refund',
    ]);
  });
});
