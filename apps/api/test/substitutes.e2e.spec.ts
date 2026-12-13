import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { BookingNotifier } from '../src/modules/bookings/application/booking-notifier.port.js';
import { Bookings } from '../src/modules/bookings/application/bookings.js';
import { addDays, today } from '../src/modules/bookings/domain/dates.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('substitutes for a booking the sitter cancelled', () => {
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

  // Each test looks at who is around, so nobody may be left over from the one before.
  beforeEach(async () => {
    await sql.query('truncate "user" cascade');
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

  async function sitterWith(
    name: string,
    prices: { boarding: number | null; visits: null; walks: null },
    weekdays = [1, 2, 3, 4, 5, 6, 7],
  ) {
    const sitter = await person(name);
    await sitter.call('PUT', '/me/sitter', { enabled: true });
    await sql.query('update profile set photo_key = $1 where user_id = $2', [
      `${crypto.randomUUID()}.webp`,
      sitter.id,
    ]);
    await sitter.call('PUT', '/me/sitter-offer', {
      description: 'Tengo un patio grande y paso las tardes en casa con ellos.',
      prices,
      pets: ['dog'],
      dogSizes: ['medium'],
      maxPets: 2,
      weekdays,
    });
    return sitter;
  }
  const boarding = (cents: number | null) => ({ boarding: cents, visits: null, walks: null });

  async function ownerWithCancelledBooking() {
    const gone = await sitterWith('Vera', boarding(2000));
    const owner = await person('Ana');
    const dog = (
      await owner.call('POST', '/me/pets', {
        name: 'Toby',
        species: 'dog',
        size: 'medium',
        birthYear: null,
        notes: null,
      })
    ).json().id;
    const ask = async (sitterId: string, from = 10, to = 12) =>
      (
        await owner.call('POST', '/me/bookings', {
          sitterId,
          service: 'boarding',
          from: addDays(today(), from),
          to: addDays(today(), to),
          petIds: [dog],
          message: null,
        })
      ).json().id as string;
    const id = await ask(gone.id);
    await gone.call('PUT', `/me/bookings/${id}/status`, { status: 'accepted' });
    await gone.call('PUT', `/me/bookings/${id}/status`, { status: 'cancelled' });
    return { owner, gone, id, ask };
  }
  const substitutes = async (who: Person, id: string) =>
    who.call('GET', `/me/bookings/${id}/substitutes`);

  it('offers who can cover the same days, with the price and how it differs', async () => {
    const { owner, id } = await ownerWithCancelledBooking();
    const dearer = await sitterWith('Dora', boarding(2500));
    const cheaper = await sitterWith('Cris', boarding(1500));
    const answer = await substitutes(owner, id);
    expect(answer.statusCode).toBe(200);
    const { substitutes: found, stay } = answer.json();
    expect(stay).toMatchObject({
      service: 'boarding',
      from: addDays(today(), 10),
      to: addDays(today(), 12),
    });
    expect(stay.petIds).toHaveLength(1);
    expect(found.map((one: { sitterId: string }) => one.sitterId).sort()).toEqual(
      [dearer.id, cheaper.id].sort(),
    );
    const byId = (sitterId: string) =>
      found.find((one: { sitterId: string }) => one.sitterId === sitterId);
    // The cancelled stay was 2 nights at 20 EUR.
    expect(byId(dearer.id)).toMatchObject({ totalCents: 5000, differenceCents: 1000 });
    expect(byId(cheaper.id)).toMatchObject({ totalCents: 3000, differenceCents: -1000 });
  });

  it('leaves out whoever cancelled, whoever cannot do it, and whoever the owner blocked', async () => {
    const { owner, id, ask, gone } = await ownerWithCancelledBooking();
    const fine = await sitterWith('Dora', boarding(2000));
    await sitterWith('Sin', boarding(null));
    await sitterWith('Lunes', boarding(2000), [1]);
    const blocked = await sitterWith('Bea', boarding(2000));
    const toBlock = await ask(blocked.id, 30, 32);
    expect((await owner.call('PUT', `/me/bookings/${toBlock}/block`)).statusCode).toBe(204);
    const { substitutes: found } = (await substitutes(owner, id)).json();
    const ids = found.map((one: { sitterId: string }) => one.sitterId);
    expect(ids).toEqual([fine.id]);
    expect(ids).not.toContain(gone.id);
  });

  it('says so when nobody is free, instead of failing', async () => {
    const { owner, id } = await ownerWithCancelledBooking();
    expect((await substitutes(owner, id)).json()).toMatchObject({ substitutes: [] });
  });

  it('is only for the owner of a booking the sitter cancelled', async () => {
    const { owner, gone, id, ask } = await ownerWithCancelledBooking();
    expect((await substitutes(gone, id)).statusCode).toBe(404);
    const stranger = await person('Pepe');
    expect((await substitutes(stranger, id)).statusCode).toBe(404);
    const kept = await ask((await sitterWith('Dora', boarding(2000))).id, 40, 41);
    expect((await substitutes(owner, kept)).statusCode).toBe(409);
    const mine = await ask((await sitterWith('Eva', boarding(2000))).id, 50, 51);
    await owner.call('PUT', `/me/bookings/${mine}/status`, { status: 'cancelled' });
    expect((await substitutes(owner, mine)).statusCode).toBe(409);
  });
});
