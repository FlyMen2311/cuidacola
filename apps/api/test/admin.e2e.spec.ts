import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('administration panel', () => {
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
        remoteAddress: `10.5.${n}.1`,
        payload,
      });
    await auth('/sign-up/email', { email, password, name, acceptTerms: true, isAdult: true });
    await sql.query('update "user" set email_verified = true where email = $1', [email]);
    const signedIn = await auth('/sign-in/email', { email, password });
    const cookie = signedIn.cookies.map((one) => `${one.name}=${one.value}`).join('; ');
    const { rows } = await sql.query('select id from "user" where email = $1', [email]);
    const id = rows[0].id as string;
    return {
      id,
      session: () => app.inject({ method: 'GET', url: '/v1/admin/session', headers: { cookie } }),
    };
  }

  const grant = (id: string) => sql.query('insert into admin (user_id) values ($1)', [id]);

  it('asks for a session before anything else', async () => {
    const response = await app.inject({ method: 'GET', url: '/v1/admin/session' });
    expect(response.statusCode).toBe(401);
  });

  it('is not there for someone who is not an administrator', async () => {
    const eva = await person('Eva');
    const response = await eva.session();
    // As if the route did not exist: the panel does not announce itself.
    expect(response.statusCode).toBe(404);
    expect(response.body).not.toMatch(/admin|SIGN_IN_AGAIN/i);
  });

  it('lets an administrator in right after signing in', async () => {
    const ana = await person('Ana');
    await grant(ana.id);
    const response = await ana.session();
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ admin: true });
  });

  it('asks an administrator to sign in again once the session is not recent', async () => {
    const ana = await person('Ana');
    await grant(ana.id);
    await sql.query(
      `update session set created_at = now() - interval '10 minutes' where user_id = $1`,
      [ana.id],
    );
    const response = await ana.session();
    expect(response.statusCode).toBe(403);
    expect(response.json().detail).toBe('SIGN_IN_AGAIN');
  });

  it('forgets an administrator whose account goes away', async () => {
    const ana = await person('Ana');
    await grant(ana.id);
    await sql.query('delete from "user" where id = $1', [ana.id]);
    const { rows } = await sql.query('select count(*) from admin where user_id = $1', [ana.id]);
    expect(rows[0].count).toBe('0');
  });
});
