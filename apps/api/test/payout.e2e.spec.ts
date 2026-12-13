import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { addDays, today } from '../src/modules/bookings/domain/dates.js';
import { PayoutGateway } from '../src/modules/payouts/application/payout-gateway.port.js';
import { FakePayoutGateway } from './support/fake-payout-gateway.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('sitter payouts', () => {
  let database: StartedPostgreSqlContainer;
  let app: NestFastifyApplication;
  let sql: pg.Client;
  let people = 0;
  const stripe = new FakePayoutGateway();

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    await runMigrations(database.getConnectionUri());
    sql = new pg.Client({ connectionString: database.getConnectionUri() });
    await sql.connect();
    vi.stubEnv('DATABASE_URL', database.getConnectionUri());
    vi.stubEnv('AUTH_SECRET', 'test-secret-that-is-at-least-32-characters');
    vi.stubEnv('PASSWORD_BREACH_CHECK', 'false');
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PayoutGateway)
      .useValue(stripe)
      .compile();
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

  const accept = (sitter: Person, id: string) =>
    sitter.call('PUT', `/me/bookings/${id}/status`, { status: 'accepted' });
  const accountOf = async (userId: string) =>
    (await sql.query('select stripe_account_id from payout_account where user_id = $1', [userId]))
      .rows[0]?.stripe_account_id as string | undefined;

  it('shows nothing set up until the sitter starts', async () => {
    const sitter = await person('Vera');
    const state = await sitter.call('GET', '/me/payouts');
    expect(state.statusCode).toBe(200);
    expect(state.json()).toEqual({ simulated: false, status: 'not_started', missing: [] });
  });

  it('sends the sitter to Stripe, with one account however many times they ask', async () => {
    const sitter = await person('Vera');
    const before = stripe.created;
    const first = await sitter.call('POST', '/me/payouts/onboarding');
    const second = await sitter.call('POST', '/me/payouts/onboarding');
    expect(first.statusCode).toBe(200);
    expect(first.json().url).toMatch(/^https:\/\/connect\.stripe\.test\//);
    expect(second.json().url).toBe(first.json().url);
    expect(stripe.created - before).toBe(1);
    expect(await accountOf(sitter.id)).toBeDefined();
    expect((await sitter.call('GET', '/me/payouts')).json()).toMatchObject({ status: 'pending' });
  });

  it('turns active when Stripe says so, and keeps that in the database', async () => {
    const sitter = await person('Vera');
    await sitter.call('POST', '/me/payouts/onboarding');
    const account = (await accountOf(sitter.id)) as string;
    expect((await sitter.call('GET', '/me/payouts')).json().missing.length).toBeGreaterThan(0);
    stripe.complete(account);
    expect((await sitter.call('GET', '/me/payouts')).json()).toMatchObject({
      status: 'active',
      missing: [],
    });
    const { rows } = await sql.query('select active from payout_account where user_id = $1', [
      sitter.id,
    ]);
    expect(rows[0].active).toBe(true);
  });

  it('needs a profile to start', async () => {
    const sitter = await person('Vera');
    await sql.query('delete from profile where user_id = $1', [sitter.id]);
    expect((await sitter.call('POST', '/me/payouts/onboarding')).statusCode).toBe(422);
    expect(await accountOf(sitter.id)).toBeUndefined();
  });

  it('refuses a booking until the sitter can be paid', async () => {
    const { sitter, id } = await booked();
    const refused = await accept(sitter, id);
    expect(refused.statusCode).toBe(409);
    expect(refused.json().detail ?? refused.json().message).toMatch(/PAYOUTS_REQUIRED/);
    await sitter.call('POST', '/me/payouts/onboarding');
    expect((await accept(sitter, id)).statusCode).toBe(409);
    // Coming back from Stripe is enough: no notice has to arrive first.
    stripe.complete((await accountOf(sitter.id)) as string);
    expect((await accept(sitter, id)).statusCode).toBe(204);
  });

  it('does not let the owner accept in the sitter place', async () => {
    const { owner, id } = await booked();
    const refused = await accept(owner, id);
    expect(refused.statusCode).toBe(409);
    expect(refused.json().detail ?? refused.json().message).not.toMatch(/PAYOUTS_REQUIRED/);
  });

  it('closes the Stripe account when the sitter deletes theirs, and only that one', async () => {
    const sitter = await person('Vera');
    const other = await person('Eva');
    await sitter.call('POST', '/me/payouts/onboarding');
    await other.call('POST', '/me/payouts/onboarding');
    const mine = (await accountOf(sitter.id)) as string;
    expect((await sitter.call('DELETE', '/me')).statusCode).toBe(204);
    expect(stripe.closed).toEqual([mine]);
    expect(await accountOf(sitter.id)).toBeUndefined();
    expect(await accountOf(other.id)).toBeDefined();
  });

  it('wants a signed-in person', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/me/payouts' });
    expect(res.statusCode).toBe(401);
  });
});
