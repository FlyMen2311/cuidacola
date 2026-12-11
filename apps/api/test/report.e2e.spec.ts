import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { addDays, today } from '../src/modules/bookings/domain/dates.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('reports', () => {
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
        remoteAddress: `10.3.${n}.1`,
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

  const report = (who: Person, id: string, reason = 'no_show', details: string | null = null) =>
    who.call('POST', `/me/bookings/${id}/report`, { reason, details });

  it('files a complaint about the other side, once each', async () => {
    const { owner, sitter, id } = await booked();
    expect((await report(owner, id, 'unsafe', '  Dejó al perro solo  ')).statusCode).toBe(204);
    const { rows } = await sql.query(
      'select reporter_id, subject_id, details, status from report where booking_id = $1',
      [id],
    );
    expect(rows).toEqual([
      {
        reporter_id: owner.id,
        subject_id: sitter.id,
        details: 'Dejó al perro solo',
        status: 'open',
      },
    ]);
    expect((await report(owner, id)).statusCode).toBe(409);
    // The other side may complain too, about the first.
    expect((await report(sitter, id, 'harassment')).statusCode).toBe(204);
    const both = await sql.query(
      'select subject_id from report where booking_id = $1 and reporter_id = $2',
      [id, sitter.id],
    );
    expect(both.rows[0].subject_id).toBe(owner.id);
  });

  it('refuses strangers and nonsense, and never lets two at once through', async () => {
    const { owner, id } = await booked();
    const stranger = await person('Eva');
    expect((await report(stranger, id)).statusCode).toBe(404);
    expect((await report(owner, id, 'rude')).statusCode).toBe(422);
    expect((await report(owner, id, 'other', 'x'.repeat(1001))).statusCode).toBe(422);
    const all = await Promise.all([report(owner, id), report(owner, id), report(owner, id)]);
    expect(all.map((one) => one.statusCode).sort()).toEqual([204, 409, 409]);
  });

  it('is in the data of who made it, and not of who received it', async () => {
    const { owner, sitter, id } = await booked();
    await report(owner, id, 'fraud');
    expect((await owner.call('GET', '/me/export')).json().reports).toMatchObject([
      { bookingId: id, reason: 'fraud' },
    ]);
    expect((await sitter.call('GET', '/me/export')).json().reports).toEqual([]);
  });
});
