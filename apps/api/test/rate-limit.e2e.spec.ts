import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { type Mail, Mailer } from '../src/modules/identity/application/mailer.port.js';

const LIMIT = 30;
const WEB = 'http://localhost:8080';

describe('limiting requests', () => {
  let database: StartedPostgreSqlContainer;
  let direct: NestFastifyApplication;
  let behindProxy: NestFastifyApplication;
  let sql: pg.Client;

  async function start(trustProxy: boolean) {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Mailer)
      .useValue({ send: async (_: Mail) => {} })
      .compile();
    const app = module.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter({ trustProxy }),
    );
    configureApp(app);
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    return app;
  }

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    await runMigrations(database.getConnectionUri());
    sql = new pg.Client({ connectionString: database.getConnectionUri() });
    await sql.connect();
    vi.stubEnv('DATABASE_URL', database.getConnectionUri());
    vi.stubEnv('AUTH_SECRET', 'test-secret-that-is-at-least-32-characters');
    vi.stubEnv('PASSWORD_BREACH_CHECK', 'false');
    vi.stubEnv('API_RATE_LIMIT', 'true');
    vi.stubEnv('API_RATE_LIMIT_PER_MINUTE', String(LIMIT));
    vi.stubEnv('INTERNAL_API_KEY', 'a-long-shared-key-for-the-web-server');
    [direct, behindProxy] = await Promise.all([start(false), start(true)]);
  });

  afterAll(async () => {
    await direct?.close();
    await behindProxy?.close();
    await sql?.end();
    await database?.stop();
    vi.unstubAllEnvs();
  });

  const call = (
    app: NestFastifyApplication,
    url: string,
    from: string,
    extra: { method?: 'GET' | 'POST'; headers?: Record<string, string>; payload?: object } = {},
  ) =>
    app.inject({
      method: extra.method ?? 'GET',
      url,
      remoteAddress: from,
      headers: { origin: WEB, ...extra.headers },
      ...(extra.payload && { payload: extra.payload }),
    });
  const statuses = async (n: number, send: (i: number) => ReturnType<typeof call>) => {
    const out: number[] = [];
    for (let i = 0; i < n; i++) out.push((await send(i)).statusCode);
    return out;
  };

  it('answers 429 with when to come back, only to the address that went over', async () => {
    const first = await statuses(LIMIT, () => call(direct, '/v1/me', '10.20.0.1'));
    expect(first.every((status) => status === 401)).toBe(true);
    const over = await call(direct, '/v1/me', '10.20.0.1');
    expect(over.statusCode).toBe(429);
    expect(over.headers['content-type']).toContain('application/problem+json');
    expect(Number(over.headers['retry-after'])).toBeGreaterThanOrEqual(1);
    expect(Number(over.headers['retry-after'])).toBeLessThanOrEqual(60);
    // Somebody else, at the same moment, is not affected.
    expect((await call(direct, '/v1/me', '10.20.0.2')).statusCode).toBe(401);
  });

  it('starts counting again when the window is over', async () => {
    await statuses(LIMIT + 1, () => call(direct, '/v1/me', '10.20.0.3'));
    expect((await call(direct, '/v1/me', '10.20.0.3')).statusCode).toBe(429);
    await sql.query(
      `update api_rate_limit set window_started_at = now() - interval '2 minutes' where key = 'api:10.20.0.3'`,
    );
    expect((await call(direct, '/v1/me', '10.20.0.3')).statusCode).toBe(401);
  });

  it('never limits the check the containers make of themselves', async () => {
    const results = await statuses(LIMIT * 2, () => call(direct, '/v1/health', '10.20.0.4'));
    expect(results.every((status) => status !== 429)).toBe(true);
  });

  it('limits some routes harder than the rest', async () => {
    const results = await statuses(12, () =>
      call(direct, '/v1/appeals/nada', '10.20.0.5', {
        method: 'POST',
        payload: { statement: 'x' },
      }),
    );
    expect(results.slice(0, 10).every((status) => status === 404)).toBe(true);
    expect(results.slice(10)).toEqual([429, 429]);
    // The rest of the API still answers this address.
    expect((await call(direct, '/v1/me', '10.20.0.5')).statusCode).toBe(401);
  });

  it('does not believe a forwarded address unless told to trust the proxy', async () => {
    // Without trust, writing another address in the header does not give a new allowance.
    const spoofed = await statuses(LIMIT + 1, (i) =>
      call(direct, '/v1/me', '10.20.0.6', { headers: { 'x-forwarded-for': `203.0.113.${i}` } }),
    );
    expect(spoofed.at(-1)).toBe(429);
  });

  it('counts each client by the address the proxy reports when it is trusted', async () => {
    // All come through the same proxy; two clients behind it have their own allowance.
    const noisy = await statuses(LIMIT + 1, () =>
      call(behindProxy, '/v1/me', '10.20.0.7', { headers: { 'x-forwarded-for': '198.51.100.1' } }),
    );
    expect(noisy.at(-1)).toBe(429);
    const quiet = await call(behindProxy, '/v1/me', '10.20.0.7', {
      headers: { 'x-forwarded-for': '198.51.100.2' },
    });
    expect(quiet.statusCode).toBe(401);
  });

  it('does not count the web server, which calls for every visitor from one address', async () => {
    const web = { 'x-internal-key': 'a-long-shared-key-for-the-web-server' };
    const results = await statuses(LIMIT * 2, () =>
      call(direct, '/v1/me', '10.20.0.10', { headers: web }),
    );
    expect(results.every((status) => status === 401)).toBe(true);
    // A wrong key is just another visitor.
    const wrong = await statuses(LIMIT + 1, () =>
      call(direct, '/v1/me', '10.20.0.11', {
        headers: { 'x-internal-key': 'guess-guess-guess-guess' },
      }),
    );
    expect(wrong.at(-1)).toBe(429);
  });

  it('keeps the sign-in attempts in the database', async () => {
    const attempt = () =>
      call(direct, '/v1/auth/sign-in/email', '10.20.0.8', {
        method: 'POST',
        payload: { email: 'nadie@example.com', password: 'una-clave-larga-1' },
      });
    const results = await statuses(7, attempt);
    expect(results).toContain(429);
    const { rows } = await sql.query(`select count(*)::int as n from rate_limit`);
    expect(rows[0].n).toBeGreaterThan(0);
  });

  it('lets requests through when the count cannot be kept, instead of going down', async () => {
    await sql.query('drop table api_rate_limit');
    expect((await call(direct, '/v1/me', '10.20.0.9')).statusCode).toBe(401);
  });
});
