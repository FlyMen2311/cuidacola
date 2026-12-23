import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { type Mail, Mailer } from '../src/modules/identity/application/mailer.port.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-larga-y-rara-42';
const details = {
  firstName: ' Ana ',
  lastName: 'García',
  postalCode: '46006',
  city: 'Valencia',
  phone: '612 345 678',
};

describe('profile', () => {
  let database: StartedPostgreSqlContainer;
  let app: NestFastifyApplication;
  let sql: pg.Client;
  const inbox: Mail[] = [];
  let address = 0;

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
      .useValue({ send: async (mail: Mail) => void inbox.push(mail) })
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

  /** A verified, signed-in person; returns their session cookie. */
  async function signedIn(email: string): Promise<string> {
    const post = (url: string, payload: object) =>
      app.inject({
        method: 'POST',
        url: `/v1/auth${url}`,
        headers: { origin: WEB },
        remoteAddress: `10.1.0.${++address}`,
        payload,
      });
    await post('/sign-up/email', {
      email,
      password,
      name: 'Ana',
      acceptTerms: true,
      isAdult: true,
    });
    const link = new URL(
      inbox.findLast((mail) => mail.to === email)?.text.match(/https?:\/\/\S+/)?.[0] ?? '',
    );
    await app.inject({ method: 'GET', url: link.pathname + link.search });
    const login = await post('/sign-in/email', { email, password });
    return login.cookies.map(({ name, value }) => `${name}=${value}`).join('; ');
  }

  const call = (method: 'GET' | 'PUT', url: string, cookie?: string, payload?: object) =>
    app.inject({
      method,
      url: `/v1${url}`,
      headers: cookie ? { cookie } : {},
      ...(payload ? { payload } : {}),
    });

  it.each([
    ['GET', '/me'],
    ['PUT', '/me/profile'],
    ['PUT', '/me/sitter'],
  ] as const)('requires a session for %s %s', async (method, url) => {
    const response = await call(method, url, undefined, method === 'PUT' ? {} : undefined);
    expect(response.statusCode).toBe(401);
    expect(response.headers['content-type']).toContain('application/problem+json');
  });

  it('starts without a profile, then saves it cleaned up', async () => {
    const cookie = await signedIn('ana@example.com');
    expect((await call('GET', '/me', cookie)).json()).toMatchObject({
      account: { name: 'Ana', email: 'ana@example.com', emailVerified: true },
      profile: null,
      photo: null,
      preview: null,
    });

    const saved = await call('PUT', '/me/profile', cookie, details);
    expect(saved.statusCode).toBe(200);
    const expected = {
      firstName: 'Ana',
      lastName: 'García',
      postalCode: '46006',
      city: 'Valencia',
      phone: '+34612345678',
      sitterEnabled: false,
    };
    expect(saved.json()).toEqual(expected);
    expect((await call('GET', '/me', cookie)).json().profile).toEqual(expected);
  });

  it('refuses a postal code that does not exist, and keeps the one there was (spec 041, FR-005)', async () => {
    const cookie = await signedIn('codigo@example.com');
    const wrong = { ...details, postalCode: '46999', city: 'Otra' };
    const first = await call('PUT', '/me/profile', cookie, wrong);
    expect(first.statusCode).toBe(422);
    expect(first.json().detail).toBe('UNKNOWN_POSTAL_CODE');
    expect((await call('GET', '/me', cookie)).json().profile).toBeNull();

    expect((await call('PUT', '/me/profile', cookie, details)).statusCode).toBe(200);
    expect((await call('PUT', '/me/profile', cookie, wrong)).statusCode).toBe(422);
    expect((await call('GET', '/me', cookie)).json().profile).toMatchObject({
      postalCode: '46006',
      city: 'Valencia',
    });
  });

  it.each([
    { postalCode: '99999' },
    { firstName: '   ' },
    { phone: 'no tengo' },
    { sitterEnabled: true },
    { userId: 'someone-else' },
  ])('refuses %o and stores nothing', async (wrong) => {
    const cookie = await signedIn(`bad${address}@example.com`);
    const response = await call('PUT', '/me/profile', cookie, { ...details, ...wrong });
    expect(response.statusCode).toBe(422);
    expect((await call('GET', '/me', cookie)).json().profile).toBeNull();
  });

  it('turns the sitter mode on and off, and keeps it when the details change', async () => {
    const cookie = await signedIn('bea@example.com');
    const early = await call('PUT', '/me/sitter', cookie, { enabled: true });
    expect(early.statusCode).toBe(409);
    expect(early.json().detail).toBe('PROFILE_REQUIRED');

    await call('PUT', '/me/profile', cookie, details);
    expect((await call('PUT', '/me/sitter', cookie, { enabled: true })).json().sitterEnabled).toBe(
      true,
    );
    const edited = await call('PUT', '/me/profile', cookie, { ...details, city: 'Paterna' });
    expect(edited.json()).toMatchObject({ city: 'Paterna', sitterEnabled: true });
    expect((await call('PUT', '/me/sitter', cookie, { enabled: false })).json().sitterEnabled).toBe(
      false,
    );
  });

  // Refreshing here would move the expiry in the database without renewing the browser's cookie.
  it('checks the session without silently extending it', async () => {
    const cookie = await signedIn('dora@example.com');
    const where = 'where user_id = (select id from "user" where email = $1)';
    await sql.query(`update session set expires_at = now() + interval '2 days' ${where}`, [
      'dora@example.com',
    ]);
    // Verifying the email and signing in each open a session: watch them all.
    const expiry = async () =>
      (
        await sql.query(`select expires_at from session ${where} order by id`, ['dora@example.com'])
      ).rows.map((row) => row.expires_at);
    const before = await expiry();

    expect((await call('GET', '/me', cookie)).statusCode).toBe(200);
    expect(await expiry()).toEqual(before);
  });

  it('shows others nothing private (SC-003)', async () => {
    const cookie = await signedIn('carla@example.com');
    await call('PUT', '/me/profile', cookie, details);
    const { rows } = await sql.query('select id from "user" where email = $1', [
      'carla@example.com',
    ]);

    // They see in their own data how others see them, and nobody gets it by asking for an id.
    const { preview } = (await call('GET', '/me', cookie)).json();
    expect(preview).toEqual({
      id: rows[0].id,
      firstName: 'Ana',
      lastInitial: 'G',
      city: 'Valencia',
      photo: null,
    });
    expect((await call('GET', `/profiles/${rows[0].id}`)).statusCode).toBe(404);
  });
  describe('an account that has not consented yet (as one made with Google)', () => {
    it('can see who it is and consent, and nothing else until then', async () => {
      const cookie = await signedIn('luz@example.com');
      await sql.query(
        `update "user" set terms_version = null, terms_accepted_at = null, adult_confirmed_at = null where email = 'luz@example.com'`,
      );

      expect((await call('GET', '/me', cookie)).json().account.consented).toBe(false);
      const blocked = await call('PUT', '/me/profile', cookie, details);
      expect(blocked.statusCode).toBe(403);
      expect(blocked.json().detail).toBe('CONSENT_REQUIRED');
      expect((await call('GET', '/me/export', cookie)).statusCode).toBe(403);

      const half = await call('PUT', '/me/consent', cookie, { acceptTerms: true, isAdult: false });
      expect(half.statusCode).toBe(422);
      expect((await call('GET', '/me', cookie)).json().account.consented).toBe(false);

      const done = await call('PUT', '/me/consent', cookie, { acceptTerms: true, isAdult: true });
      expect(done.statusCode).toBe(204);
      expect((await call('GET', '/me', cookie)).json().account.consented).toBe(true);
      expect((await call('PUT', '/me/profile', cookie, details)).statusCode).toBe(200);
    });

    it('is recorded with the terms version it accepted', async () => {
      const { rows } = await sql.query(
        `select terms_version, terms_accepted_at from "user" where email = 'luz@example.com'`,
      );
      expect(rows[0].terms_version).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(rows[0].terms_accepted_at).toBeInstanceOf(Date);
    });
  });
});
