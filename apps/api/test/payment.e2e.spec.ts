import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { addDays, today } from '../src/modules/bookings/domain/dates.js';
import { Payments } from '../src/modules/payments/application/payments.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('payments', () => {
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
  const state = async (who: Person, id: string) =>
    (await who.call('GET', `/me/bookings/${id}/payment`)).json();
  const accept = async (sitter: Person, id: string) =>
    sitter.call('PUT', `/me/bookings/${id}/status`, { status: 'accepted' });
  const moveTo = (id: string, daysFromToday: number) =>
    sql.query('update booking set from_date = $2, to_date = $2 where id = $1', [
      id,
      addDays(today(), daysFromToday),
    ]);

  it('holds the money once accepted, with the commission worked out', async () => {
    const { owner, sitter, id } = await booked();
    expect(await state(owner, id)).toMatchObject({
      simulated: true,
      status: 'unpaid',
      canPay: false,
    });
    expect((await pay(owner, id)).statusCode).toBe(409);
    await accept(sitter, id);
    expect(await state(owner, id)).toMatchObject({
      status: 'unpaid',
      canPay: true,
      amountCents: 950,
    });
    expect((await state(sitter, id)).canPay).toBe(false);
    expect((await pay(sitter, id)).statusCode).toBe(404);
    expect((await pay(owner, id)).statusCode).toBe(204);
    expect(await state(sitter, id)).toMatchObject({
      status: 'held',
      feeCents: 143,
      payoutCents: 807,
    });
    expect((await pay(owner, id)).statusCode).toBe(409);
  });

  it('refuses strangers and never charges twice at once', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    const stranger = await person('Eva');
    expect((await stranger.call('GET', `/me/bookings/${id}/payment`)).statusCode).toBe(404);
    const all = await Promise.all([pay(owner, id), pay(owner, id), pay(owner, id)]);
    expect(all.map((one) => one.statusCode).sort()).toEqual([204, 409, 409]);
    const { rows } = await sql.query('select count(*) from payment where booking_id = $1', [id]);
    expect(rows[0].count).toBe('1');
  });

  it('hands the money over once the care has taken place', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    await moveTo(id, 0);
    expect((await state(sitter, id)).status).toBe('held');
    await moveTo(id, -2);
    expect(await state(sitter, id)).toMatchObject({ status: 'released', payoutCents: 807 });
    expect((await state(owner, id)).status).toBe('released');
  });

  it('gives it all back when cancelled before it starts', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    expect(
      (await owner.call('PUT', `/me/bookings/${id}/status`, { status: 'cancelled' })).statusCode,
    ).toBe(204);
    expect(await state(owner, id)).toMatchObject({ status: 'refunded', amountCents: 950 });
    expect((await pay(owner, id)).statusCode).toBe(409);
  });

  it('settles from the timer path too, and only once', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    await moveTo(id, -2);
    const payments = app.get(Payments);
    expect(await payments.settle()).toBe(1);
    expect(await payments.settle()).toBe(0);
  });
});
