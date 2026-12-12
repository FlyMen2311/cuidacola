import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { addDays, today } from '../src/modules/bookings/domain/dates.js';
import { type Mail, Mailer } from '../src/modules/identity/application/mailer.port.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('blocking people', () => {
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
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Mailer)
      .useValue({ send: async (_: Mail) => {} })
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
    const email = `bloqueo${n}@example.com`;
    const auth = (path: string, payload: object) =>
      app.inject({
        method: 'POST',
        url: `/v1/auth${path}`,
        headers: { origin: WEB },
        remoteAddress: `10.8.${n}.1`,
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

  async function sitterAndOwner() {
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
    ).json().id as string;
    const ask = () =>
      owner.call('POST', '/me/bookings', {
        sitterId: sitter.id,
        service: 'walks',
        from: addDays(today(), 3),
        to: addDays(today(), 3),
        petIds: [dog],
        message: null,
      });
    const first = (await ask()).json().id as string;
    return { sitter, owner, ask, first };
  }

  it('stops either of them asking the other for a booking, and says nothing to the other', async () => {
    const { sitter, owner, ask, first } = await sitterAndOwner();
    expect((await owner.call('PUT', `/me/bookings/${first}/block`)).statusCode).toBe(204);
    // Twice is the same as once.
    expect((await owner.call('PUT', `/me/bookings/${first}/block`)).statusCode).toBe(204);
    const refused = await ask();
    expect(refused.statusCode).toBe(404);
    expect(refused.json().detail).toBe('SITTER_NOT_FOUND');

    // The sitter, who was not told, sees nothing of it.
    expect((await sitter.call('GET', '/me/blocks')).json()).toEqual({ blocked: [] });
    const mine = (await owner.call('GET', '/me/blocks')).json().blocked;
    expect(mine).toMatchObject([{ name: 'Vera S.' }]);
    // Neither the list nor the block shows the account id of the other person.
    expect(JSON.stringify(mine)).not.toContain(sitter.id);

    expect((await owner.call('DELETE', `/me/blocks/${mine[0].id}`)).statusCode).toBe(204);
    // Allowed again: what is left to refuse is that the first request is still waiting.
    expect((await ask()).json().detail).toBe('DUPLICATE_REQUEST');
  });

  it('works the same when the sitter is the one who blocks, without learning who the owner is', async () => {
    const { sitter, owner, ask, first } = await sitterAndOwner();
    expect((await sitter.call('PUT', `/me/bookings/${first}/block`)).statusCode).toBe(204);
    expect((await ask()).statusCode).toBe(404);
    expect(JSON.stringify((await sitter.call('GET', '/me/blocks')).json())).not.toContain(owner.id);
  });

  it('only lets someone block from a booking of theirs, and only undo their own blocks', async () => {
    const { owner, first } = await sitterAndOwner();
    const stranger = await person('Luz');
    expect((await stranger.call('PUT', `/me/bookings/${first}/block`)).statusCode).toBe(404);
    await owner.call('PUT', `/me/bookings/${first}/block`);
    const id = (await owner.call('GET', '/me/blocks')).json().blocked[0].id;
    await stranger.call('DELETE', `/me/blocks/${id}`);
    expect((await owner.call('GET', '/me/blocks')).json().blocked).toHaveLength(1);
  });

  it('requires a session', async () => {
    const response = await app.inject({ method: 'GET', url: '/v1/me/blocks' });
    expect(response.statusCode).toBe(401);
  });
});
