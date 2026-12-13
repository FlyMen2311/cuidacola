import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { type Mail, Mailer } from '../src/modules/identity/application/mailer.port.js';
import { AccountStore } from '../src/modules/profiles/application/account-store.port.js';
import { ErasureLedger } from '../src/modules/profiles/application/erasure-ledger.port.js';
import { reapplyErasures } from '../src/modules/profiles/application/reapply-erasures.js';

/** The object store of the real thing, played by memory. */
class MemoryLedger extends ErasureLedger {
  entries = new Set<string>();
  failing = false;
  async record(userId: string) {
    if (this.failing) throw new Error('store down');
    this.entries.add(userId);
  }
  async forget(userId: string) {
    this.entries.delete(userId);
  }
  async all() {
    return [...this.entries];
  }
}

const WEB = 'http://localhost:8080';
const password = 'una-clave-larga-y-rara-42';
const details = {
  firstName: 'Ana',
  lastName: 'García',
  postalCode: '46006',
  city: 'Valencia',
  phone: '612345678',
};

describe('my data', () => {
  let database: StartedPostgreSqlContainer;
  let app: NestFastifyApplication;
  let sql: pg.Client;
  const inbox: Mail[] = [];
  const ledger = new MemoryLedger();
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
      .overrideProvider(ErasureLedger)
      .useValue(ledger)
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

  const auth = (url: string, payload: object) =>
    app.inject({
      method: 'POST',
      url: `/v1/auth${url}`,
      headers: { origin: WEB },
      remoteAddress: `10.2.0.${++address}`,
      payload,
    });

  async function signedIn(email: string): Promise<string> {
    await auth('/sign-up/email', {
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
    const login = await auth('/sign-in/email', { email, password });
    const cookie = login.cookies.map(({ name, value }) => `${name}=${value}`).join('; ');
    await app.inject({
      method: 'PUT',
      url: '/v1/me/profile',
      headers: { cookie },
      payload: details,
    });
    return cookie;
  }

  const call = (method: 'GET' | 'DELETE', url: string, cookie?: string) =>
    app.inject({ method, url: `/v1${url}`, headers: cookie ? { cookie } : {} });

  /** Rows in any table that still point at this person. */
  async function traces(userId: string): Promise<number> {
    const { rows } = await sql.query(
      `select (select count(*) from "user" where id = $1)
            + (select count(*) from profile where user_id = $1)
            + (select count(*) from session where user_id = $1)
            + (select count(*) from account where user_id = $1)
            + (select count(*) from verification where value = $1) as total`,
      [userId],
    );
    return Number(rows[0].total);
  }

  const idOf = async (email: string): Promise<string> =>
    (await sql.query('select id from "user" where email = $1', [email])).rows[0].id;

  it('requires a session', async () => {
    expect((await call('GET', '/me/export')).statusCode).toBe(401);
    expect((await call('DELETE', '/me')).statusCode).toBe(401);
  });

  it('exports my data without secrets or anyone else’s', async () => {
    const cookie = await signedIn('ana@example.com');
    await signedIn('otra@example.com');
    const response = await call('GET', '/me/export', cookie);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      account: { email: 'ana@example.com', termsVersion: '2026-12-11' },
      profile: { lastName: 'García', phone: '+34612345678' },
      signInMethods: [{ provider: 'credential' }],
    });
    expect(response.json().sessions.length).toBeGreaterThan(0);

    const secrets = await sql.query('select password from account where password is not null');
    const tokens = await sql.query('select token from session');
    for (const secret of [
      ...secrets.rows.map((r) => r.password),
      ...tokens.rows.map((r) => r.token),
    ]) {
      expect(response.body).not.toContain(secret);
    }
    expect(response.body).not.toContain('otra@example.com');
  });

  it('refuses to delete with a session that is not recent', async () => {
    const cookie = await signedIn('bea@example.com');
    const id = await idOf('bea@example.com');
    await sql.query(
      `update session set created_at = now() - interval '10 minutes' where user_id = $1`,
      [id],
    );

    const response = await call('DELETE', '/me', cookie);
    expect(response.statusCode).toBe(403);
    expect(response.json().detail).toBe('SIGN_IN_AGAIN');
    expect(await traces(id)).toBeGreaterThan(0);
  });

  it('deletes everything, closes the sessions and says so by email', async () => {
    const cookie = await signedIn('carla@example.com');
    const keeper = await signedIn('dora@example.com');
    const id = await idOf('carla@example.com');
    await auth('/request-password-reset', { email: 'carla@example.com' });

    // The reset link is a row of its own: make sure there is something to clean up.
    const pending = await sql.query('select 1 from verification where value = $1', [id]);
    expect(pending.rowCount).toBe(1);

    expect((await call('DELETE', '/me', cookie)).statusCode).toBe(204);

    expect(await traces(id)).toBe(0);
    expect((await call('GET', '/me', cookie)).statusCode).toBe(401);
    expect((await call('GET', `/profiles/${id}`)).statusCode).toBe(404);
    expect((await call('GET', '/me', keeper)).statusCode).toBe(200);
    await vi.waitFor(() =>
      expect(inbox.some((m) => m.to === 'carla@example.com' && /borrado/.test(m.subject))).toBe(
        true,
      ),
    );
  });
  it('leaves the erasure written down outside the database, and does not erase when it cannot', async () => {
    const cookie = await signedIn('fina@example.com');
    const id = await idOf('fina@example.com');

    ledger.failing = true;
    const refused = await call('DELETE', '/me', cookie);
    ledger.failing = false;
    expect(refused.statusCode).toBe(503);
    expect(await traces(id)).toBeGreaterThan(0);
    expect(ledger.entries.has(id)).toBe(false);

    expect((await call('DELETE', '/me', cookie)).statusCode).toBe(204);
    expect(ledger.entries.has(id)).toBe(true);
  });

  it('erases again, after a restore, whoever the restore brought back', async () => {
    const cookie = await signedIn('gema@example.com');
    const kept = await signedIn('hugo@example.com');
    const id = await idOf('gema@example.com');
    // She asked to be erased after the backup was made: the restored database still has her.
    ledger.entries.add(id);
    expect(await traces(id)).toBeGreaterThan(0);

    const result = await reapplyErasures({
      ledger,
      store: app.get(AccountStore),
      photos: { discard: async () => {} },
    });

    expect(result.erasedAgain).toBeGreaterThanOrEqual(1);
    expect(await traces(id)).toBe(0);
    expect((await call('GET', '/me', cookie)).statusCode).toBe(401);
    expect((await call('GET', '/me', kept)).statusCode).toBe(200);
    // Running it again finds nothing left to do.
    expect(
      (
        await reapplyErasures({
          ledger,
          store: app.get(AccountStore),
          photos: { discard: async () => {} },
        })
      ).erasedAgain,
    ).toBe(0);
  });
});
