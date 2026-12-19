import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { addDays, today } from '../src/modules/bookings/domain/dates.js';
import { LedgerCheck } from '../src/modules/payments/application/ledger-check.js';
import { Payments } from '../src/modules/payments/application/payments.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

/** Spec 022, story 2: what the ledger wrote stays as it was, whoever tries and whatever goes. */
describe('the ledger of money', () => {
  let database: StartedPostgreSqlContainer;
  let app: NestFastifyApplication;
  let sql: pg.Client;
  let people = 0;

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    await runMigrations(database.getConnectionUri());
    sql = new pg.Client({ connectionString: database.getConnectionUri() });
    await sql.connect();
    vi.stubEnv('DATABASE_URL', database.getConnectionUri());
    vi.stubEnv('AUTH_SECRET', 'test-secret-that-is-at-least-32-characters');
    vi.stubEnv('PASSWORD_BREACH_CHECK', 'false');
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    configureApp(app);
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app?.close();
    await sql?.end();
    await database?.stop();
    vi.unstubAllEnvs();
  });

  async function person(name: string) {
    const n = ++people;
    const email = `persona${n}@example.com`;
    const auth = (path: string, payload: object) =>
      app.inject({
        method: 'POST',
        url: `/v1/auth${path}`,
        headers: { origin: WEB },
        remoteAddress: `10.4.${n}.1`,
        payload,
      });
    await auth('/sign-up/email', { email, password, name, acceptTerms: true, isAdult: true });
    await sql.query('update "user" set email_verified = true where email = $1', [email]);
    const signedIn = await auth('/sign-in/email', { email, password });
    const cookie = signedIn.cookies.map((one) => `${one.name}=${one.value}`).join('; ');
    const call = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload?: object) =>
      app.inject({
        method,
        url: `/v1${url}`,
        headers: { cookie, origin: WEB },
        ...(payload && { payload }),
      });
    await call('PUT', '/me/profile', {
      firstName: name,
      lastName: 'Secreto',
      postalCode: '46006',
      city: 'Valencia',
      phone: null,
    });
    const { rows } = await sql.query('select id from "user" where email = $1', [email]);
    return { id: rows[0].id as string, call };
  }

  type Person = Awaited<ReturnType<typeof person>>;

  async function booked(): Promise<{ owner: Person; sitter: Person; id: string }> {
    const sitter = await person('Vera');
    const owner = await person('Ana');
    await sitter.call('PUT', '/me/sitter', { enabled: true });
    await sql.query('update profile set photo_key = $1 where user_id = $2', [
      `${crypto.randomUUID()}.webp`,
      sitter.id,
    ]);
    await sitter.call('PUT', '/me/sitter-offer', {
      description: 'Tengo un patio grande y paso las tardes en casa con ellos.',
      prices: { boarding: null, visits: null, walks: 950 },
      pets: ['dog'],
      dogSizes: ['medium'],
      maxPets: 5,
      weekdays: [1, 2, 3, 4, 5, 6, 7],
    });
    const dog = (
      await owner.call('POST', '/me/pets', {
        name: 'Toby',
        species: 'dog',
        size: 'medium',
        birthYear: null,
        notes: null,
      })
    ).json().id;
    const asked = await owner.call('POST', '/me/bookings', {
      sitterId: sitter.id,
      service: 'walks',
      from: addDays(today(), 3),
      to: addDays(today(), 3),
      petIds: [dog],
      message: null,
    });
    return { owner, sitter, id: asked.json().id };
  }

  const pay = (who: Person, id: string) => who.call('POST', `/me/bookings/${id}/payment`);
  const accept = async (sitter: Person, id: string) =>
    sitter.call('PUT', `/me/bookings/${id}/status`, { status: 'accepted' });
  const moveTo = (id: string, daysFromToday: number) =>
    sql.query('update booking set from_date = $2, to_date = $2 where id = $1', [
      id,
      addDays(today(), daysFromToday),
    ]);

  /** A booking whose money was held and then handed over to the sitter. */
  async function settled() {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    await moveTo(id, -3);
    await app.get(Payments).settle(id);
    return { owner, sitter, id };
  }
  const everything = async (id: string) =>
    (await sql.query('select * from ledger_entry where booking_id = $1 order by kind', [id])).rows;

  it('refuses to change, erase or empty what it wrote, with the account of the API', async () => {
    const { id } = await settled();
    const before = await everything(id);
    expect(before.map((one) => one.kind)).toEqual(['fee', 'held', 'payout']);
    for (const change of [
      `update ledger_entry set amount_cents = 1 where booking_id = '${id}'`,
      `update ledger_entry set booking_id = 'otra' where booking_id = '${id}'`,
      `delete from ledger_entry where booking_id = '${id}'`,
      'truncate ledger_entry',
    ]) {
      await expect(sql.query(change)).rejects.toThrow(/append-only/);
    }
    expect(await everything(id)).toEqual(before);
  });

  it('corrects an entry with another that names it, and keeps the first', async () => {
    const { id } = await settled();
    const [fee] = (await everything(id)).filter((one) => one.kind === 'fee');
    await sql.query(
      `insert into ledger_entry (id, booking_id, kind, amount_cents, reference, cause, corrects)
       values ($1, $2, 'correction', 10, $3, 'correction', $4)`,
      [crypto.randomUUID(), id, fee.reference, fee.id],
    );
    const after = await everything(id);
    expect(after.map((one) => one.kind)).toEqual(['correction', 'fee', 'held', 'payout']);
    expect(after.find((one) => one.kind === 'fee')).toEqual(fee);
    // The payment still says the whole fee, so the daily check finds the 10 cents (FR-009).
    const found = await app.get(LedgerCheck).run();
    expect(found.mismatched).toBe(1);
  });

  it('keeps the entries whole when an account goes, with nothing that names the person', async () => {
    const { owner, sitter, id } = await settled();
    const before = await everything(id);
    expect((await owner.call('DELETE', '/me')).statusCode).toBe(204);
    expect((await sitter.call('DELETE', '/me')).statusCode).toBe(204);
    expect(await everything(id)).toEqual(before);
    // Only the booking, the charge and the figures: no column could hold a name, an email or an account.
    const { rows } = await sql.query(
      `select column_name from information_schema.columns where table_name = 'ledger_entry' order by 1`,
    );
    expect(rows.map((one) => one.column_name)).toEqual([
      'amount_cents',
      'booking_id',
      'cause',
      'corrects',
      'created_at',
      'currency',
      'decision_id',
      'id',
      'kind',
      'reference',
    ]);
    for (const person of [owner, sitter]) {
      const text = JSON.stringify(before);
      expect(text).not.toContain(person.id);
    }
  });
});
