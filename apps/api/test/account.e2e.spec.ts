import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { env } from '../src/config/env.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { RANGE_URL } from '../src/modules/identity/adapters/breached-password.js';
import { type Mail, Mailer } from '../src/modules/identity/application/mailer.port.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-larga-y-rara-42';

describe('account with email', () => {
  let database: StartedPostgreSqlContainer;
  let app: NestFastifyApplication;
  let sql: pg.Client;
  const inbox: Mail[] = [];
  let address = 0;

  const leakService = { down: false };

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    await runMigrations(database.getConnectionUri());
    sql = new pg.Client({ connectionString: database.getConnectionUri() });
    await sql.connect();

    vi.stubEnv('DATABASE_URL', database.getConnectionUri());
    vi.stubEnv('AUTH_SECRET', 'test-secret-that-is-at-least-32-characters');
    // The leak service is played by the test: it knows one password, and can go down.
    const real = globalThis.fetch;
    vi.stubGlobal('fetch', async (input: string | URL | Request, init?: RequestInit) => {
      if (!String(input).startsWith(RANGE_URL)) return real(input, init);
      return leakService.down
        ? new Response('', { status: 503 })
        : new Response('1E4C9B93F3F0682250B6CF8331B7EE68FD8:52');
    });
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
    vi.unstubAllGlobals();
  });

  // A different client address per request keeps tests clear of each other's rate limits.
  const post = (path: string, payload: object, remoteAddress = `10.0.0.${++address}`) =>
    app.inject({
      method: 'POST',
      url: `/v1/auth${path}`,
      headers: { origin: WEB },
      remoteAddress,
      payload,
    });

  const signUp = (email: string, extra: object = {}) =>
    post('/sign-up/email', {
      email,
      password,
      name: 'Ana',
      acceptTerms: true,
      isAdult: true,
      callbackURL: `${WEB}/`,
      ...extra,
    });

  const linkFor = (email: string, subject: RegExp) => {
    const mail = inbox.findLast((item) => item.to === email && subject.test(item.subject));
    const url = new URL(mail?.text.match(/https?:\/\/\S+/)?.[0] ?? 'http://missing');
    return url.pathname + url.search;
  };

  const verify = (email: string) => app.inject({ method: 'GET', url: linkFor(email, /Confirma/) });

  const cookieOf = (response: { cookies: { name: string; value: string }[] }) =>
    response.cookies.map(({ name, value }) => `${name}=${value}`).join('; ');

  it('creates the account, records consent and waits for the email to be verified', async () => {
    expect((await signUp('ana@example.com')).statusCode).toBe(200);

    const { rows } = await sql.query('select * from "user" where email = $1', ['ana@example.com']);
    expect(rows[0]).toMatchObject({ email_verified: false, terms_version: '2026-12-11' });
    expect(rows[0].adult_confirmed_at).toBeInstanceOf(Date);

    const early = await post('/sign-in/email', { email: 'ana@example.com', password });
    expect(early.statusCode).toBe(403);
  });

  it('signs in after following the verification link and keeps the session', async () => {
    await signUp('bea@example.com');
    const verified = await verify('bea@example.com');
    expect(verified.statusCode).toBe(302);

    const login = await post('/sign-in/email', { email: 'bea@example.com', password });
    expect(login.statusCode).toBe(200);
    expect(login.cookies[0]).toMatchObject({ httpOnly: true, sameSite: 'Lax' });

    const me = await app.inject({
      method: 'GET',
      url: '/v1/auth/get-session',
      headers: { cookie: cookieOf(login) },
    });
    expect(me.json().user.email).toBe('bea@example.com');
    expect(me.json().user).not.toHaveProperty('termsVersion');
  });

  // A phone obeys a redirect by opening the browser, throwing the person out of the app.
  it('signs in without asking the client to go anywhere', async () => {
    await signUp('fina@example.com');
    await verify('fina@example.com');
    const login = await post('/sign-in/email', {
      email: 'fina@example.com',
      password,
      callbackURL: 'cuidacola:///account',
    });
    expect(login.statusCode).toBe(200);
    expect(login.json().redirect).toBe(false);
    expect(login.json()).not.toHaveProperty('url');
  });

  // On a phone the link of the email opens in the browser, which cannot hand a cookie to the app: the
  // session travels in the address the server sends the person back to (spec 002, T019).
  it('hands the session to the app in the link it sends back after verifying', async () => {
    await signUp('movil@example.com', { callbackURL: 'cuidacola:///account?intent=sitter' });
    const done = await verify('movil@example.com');
    expect(done.statusCode).toBe(302);
    const back = new URL(String(done.headers.location));
    expect(back.protocol).toBe('cuidacola:');
    expect(back.pathname).toBe('/account');
    expect(back.searchParams.get('intent')).toBe('sitter');
    const cookie = back.searchParams.get('cookie') ?? '';
    expect(cookie).toContain('session_token');

    // What the app stores out of it is a working session.
    const header = [...cookie.matchAll(/([\w.-]*session_token)=([^;,\s]+)/g)]
      .map(([, name, value]) => `${name}=${value}`)
      .join('; ');
    const me = await app.inject({
      method: 'GET',
      url: '/v1/auth/get-session',
      headers: { cookie: header },
    });
    expect(me.json().user.email).toBe('movil@example.com');
  });

  it.each([
    [{ acceptTerms: false }, 'TERMS_NOT_ACCEPTED'],
    [{ isAdult: false }, 'NOT_ADULT'],
  ])('refuses sign-up with %o and creates nothing', async (extra, code) => {
    const response = await signUp('no@example.com', extra);
    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe(code);
    const { rowCount } = await sql.query('select 1 from "user" where email = $1', [
      'no@example.com',
    ]);
    expect(rowCount).toBe(0);
  });

  it('refuses an oversized name and ignores an image sent by the client', async () => {
    const long = await signUp('largo@example.com', { name: 'a'.repeat(61) });
    expect(long.json().code).toBe('INVALID_NAME');

    await signUp('foto@example.com', { image: 'https://evil.example/x.png' });
    const { rows } = await sql.query('select image from "user" where email = $1', [
      'foto@example.com',
    ]);
    expect(rows[0].image).toBeNull();
  });

  it('does not expose library endpoints we do not use', async () => {
    for (const path of ['/update-user', '/change-email', '/delete-user']) {
      expect((await post(path, {})).statusCode).toBe(404);
    }
  });

  it('answers the same for a new and an already registered email', async () => {
    const first = await signUp('carla@example.com');
    const again = await signUp('carla@example.com');
    expect(again.statusCode).toBe(first.statusCode);
    expect(Object.keys(again.json().user).sort()).toEqual(Object.keys(first.json().user).sort());
    await vi.waitFor(() =>
      expect(inbox.some((m) => m.to === 'carla@example.com' && /Ya tienes/.test(m.subject))).toBe(
        true,
      ),
    );
  });

  it('links to signing in and to a new password for whoever already has an account', async () => {
    await signUp('elsa@example.com');
    await signUp('elsa@example.com');
    const mail = await vi.waitFor(() => {
      const found = inbox.find((m) => m.to === 'elsa@example.com' && /Ya tienes/.test(m.subject));
      if (!found) throw new Error('not sent yet');
      return found;
    });
    // Only the screens: neither the address nor a code that would open the account.
    const web = env().WEB_ORIGINS[0];
    expect(mail.text.match(/https?:\/\/\S+/g)).toEqual([
      `${web}/sign-in`,
      `${web}/forgot-password`,
    ]);
    expect(mail.text).toContain('Si no has sido tú');
  });

  it('answers the same when asking to reset a password that has no account', async () => {
    await signUp('dora@example.com');
    const known = await post('/request-password-reset', { email: 'dora@example.com' });
    const unknown = await post('/request-password-reset', { email: 'nadie@example.com' });
    expect(unknown.statusCode).toBe(known.statusCode);
    expect(unknown.json()).toEqual(known.json());
  });

  it('resets the password once and closes the open sessions', async () => {
    await signUp('eva@example.com');
    await verify('eva@example.com');
    const login = await post('/sign-in/email', { email: 'eva@example.com', password });

    await post('/request-password-reset', { email: 'eva@example.com', redirectTo: `${WEB}/reset` });
    const redirect = await app.inject({ method: 'GET', url: linkFor('eva@example.com', /Cambia/) });
    const token = new URL(String(redirect.headers.location)).searchParams.get('token');
    const newPassword = `${password}-changed`;

    expect((await post('/reset-password', { token, newPassword })).statusCode).toBe(200);
    expect((await post('/reset-password', { token, newPassword })).statusCode).toBe(400);

    const old = await app.inject({
      method: 'GET',
      url: '/v1/auth/get-session',
      headers: { cookie: cookieOf(login) },
    });
    expect(old.json()).toBeNull();
  });

  it('slows down repeated sign-in attempts from one address', async () => {
    const attempts = [];
    for (let i = 0; i < 8; i++) {
      attempts.push(
        (await post('/sign-in/email', { email: 'x@example.com', password }, '10.9.9.9')).statusCode,
      );
    }
    expect(attempts).toContain(429);
  });

  it('lets the web app call it with credentials and nobody else', async () => {
    const preflight = (origin: string) =>
      app.inject({
        method: 'OPTIONS',
        url: '/v1/auth/sign-in/email',
        headers: { origin, 'access-control-request-method': 'POST' },
      });
    const allowed = await preflight(WEB);
    expect(allowed.headers['access-control-allow-origin']).toBe(WEB);
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');
    expect(
      (await preflight('https://evil.example')).headers['access-control-allow-origin'],
    ).toBeUndefined();
  });

  it('refuses a leaked password, and any password it could not check', async () => {
    const leaked = await signUp('filtrada@example.com', { password: 'password' });
    expect(leaked.statusCode).toBe(400);
    expect(leaked.json().code).toBe('PASSWORD_COMPROMISED');

    const reset = await post('/reset-password', { token: 'cualquiera', newPassword: 'password' });
    expect(reset.json().code).toBe('PASSWORD_COMPROMISED');

    leakService.down = true;
    const unchecked = await signUp('sin-servicio@example.com');
    leakService.down = false;
    expect(unchecked.statusCode).toBe(503);
    expect(unchecked.json().code).toBe('PASSWORD_CHECK_UNAVAILABLE');
  });
});
