import { fileURLToPath } from 'node:url';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import sharp from 'sharp';
import { GenericContainer, type StartedTestContainer, Wait } from 'testcontainers';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { type Mail, Mailer } from '../src/modules/identity/application/mailer.port.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-larga-y-rara-42';
const accessKey = `GK${'1'.repeat(24)}`;
const secretKey = '2'.repeat(64);

/** A wide JPEG that says where it was taken, as a phone would write it. */
const photograph = () =>
  sharp({ create: { width: 1200, height: 800, channels: 3, background: '#c8864a' } })
    .withExif({ IFD0: { Copyright: 'Ana' }, IFD3: { GPSLatitudeRef: 'N' } })
    .jpeg()
    .toBuffer();

describe('profile photo', () => {
  let database: StartedPostgreSqlContainer;
  let storage: StartedTestContainer;
  let app: NestFastifyApplication;
  const inbox: Mail[] = [];
  let address = 0;

  beforeAll(async () => {
    [database, storage] = await Promise.all([
      new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start(),
      new GenericContainer('dxflrs/garage:v2.6.0')
        .withCommand(['/garage', 'server', '--single-node', '--default-bucket'])
        .withCopyFilesToContainer([
          {
            source: fileURLToPath(new URL('../../../infra/garage.toml', import.meta.url)),
            target: '/etc/garage.toml',
          },
        ])
        .withEnvironment({
          GARAGE_RPC_SECRET: '3'.repeat(64),
          GARAGE_DEFAULT_ACCESS_KEY: accessKey,
          GARAGE_DEFAULT_SECRET_KEY: secretKey,
          GARAGE_DEFAULT_BUCKET: 'cuidacola',
        })
        .withExposedPorts(3900)
        .withWaitStrategy(Wait.forLogMessage(/S3 API server listening/))
        .start(),
    ]);
    await runMigrations(database.getConnectionUri());

    vi.stubEnv('DATABASE_URL', database.getConnectionUri());
    vi.stubEnv('AUTH_SECRET', 'test-secret-that-is-at-least-32-characters');
    vi.stubEnv('PASSWORD_BREACH_CHECK', 'false');
    vi.stubEnv('S3_ENDPOINT', `http://${storage.getHost()}:${storage.getMappedPort(3900)}`);
    vi.stubEnv('S3_ACCESS_KEY', accessKey);
    vi.stubEnv('S3_SECRET_KEY', secretKey);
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
    await storage?.stop();
    await database?.stop();
    vi.unstubAllEnvs();
  });

  const post = (path: string, payload: object) =>
    app.inject({
      method: 'POST',
      url: `/v1/auth${path}`,
      headers: { origin: WEB },
      remoteAddress: `10.0.1.${++address}`,
      payload,
    });

  /** A confirmed account with a session, and optionally its profile. */
  const person = async (email: string, withProfile = true) => {
    await post('/sign-up/email', {
      email,
      password,
      name: 'Ana',
      isAdult: true,
      acceptTerms: true,
    });
    const link = new URL(
      inbox
        .filter((mail) => mail.to === email)
        .at(-1)
        ?.text.match(/https?:\/\/\S+/)?.[0] ?? '',
    );
    await app.inject({ url: link.pathname + link.search });
    const login = await post('/sign-in/email', { email, password });
    const cookie = login.cookies.map(({ name, value }) => `${name}=${value}`).join('; ');
    if (withProfile) {
      await app.inject({
        method: 'PUT',
        url: '/v1/me/profile',
        headers: { cookie },
        payload: {
          firstName: 'Ana',
          lastName: 'Gil',
          postalCode: '46006',
          city: 'Valencia',
          phone: null,
        },
      });
    }
    return cookie;
  };

  const upload = (cookie: string, payload: Buffer, type = 'image/jpeg') =>
    app.inject({
      method: 'PUT',
      url: '/v1/me/photo',
      headers: { cookie, 'content-type': type },
      payload,
    });

  const me = async (cookie: string) =>
    (await app.inject({ url: '/v1/me', headers: { cookie } })).json();

  it('keeps a square copy without the metadata that says where it was taken', async () => {
    const cookie = await person('foto@example.com');
    const original = await photograph();
    expect((await sharp(original).metadata()).exif).toBeDefined();

    const saved = await upload(cookie, original);
    expect(saved.statusCode).toBe(200);
    const { photo } = saved.json();

    const served = await app.inject({ url: photo });
    expect(served.statusCode).toBe(200);
    expect(served.headers['content-type']).toBe('image/webp');
    const stored = await sharp(served.rawPayload).metadata();
    expect([stored.width, stored.height, stored.exif]).toEqual([512, 512, undefined]);

    const mine = await me(cookie);
    expect(mine.photo).toBe(photo);
    expect(mine.preview.photo).toBe(photo);
  });

  it('forgets the old file when the photo is replaced or removed', async () => {
    const cookie = await person('cambia@example.com');
    const first = (await upload(cookie, await photograph())).json().photo;
    const second = (await upload(cookie, await photograph())).json().photo;
    expect(second).not.toBe(first);
    expect((await app.inject({ url: first })).statusCode).toBe(404);

    const removed = await app.inject({
      method: 'DELETE',
      url: '/v1/me/photo',
      headers: { cookie },
    });
    expect(removed.statusCode).toBe(204);
    expect((await app.inject({ url: second })).statusCode).toBe(404);
    expect((await me(cookie)).photo).toBeNull();
  });

  it('deletes the photo with the account', async () => {
    const cookie = await person('adios@example.com');
    const { photo } = (await upload(cookie, await photograph())).json();
    const gone = await app.inject({ method: 'DELETE', url: '/v1/me', headers: { cookie } });
    expect(gone.statusCode).toBe(204);
    expect((await app.inject({ url: photo })).statusCode).toBe(404);
  });

  it('refuses what is not an accepted picture, whatever it claims to be', async () => {
    const cookie = await person('truco@example.com');
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>');
    expect((await upload(cookie, Buffer.from('hola'))).statusCode).toBe(422);
    expect((await upload(cookie, svg, 'image/png')).statusCode).toBe(422);
    expect((await upload(cookie, Buffer.alloc(6 * 1024 * 1024))).statusCode).toBe(413);
  });

  it('needs a session and a profile', async () => {
    expect((await upload('', await photograph())).statusCode).toBe(401);
    const cookie = await person('sinperfil@example.com', false);
    expect((await upload(cookie, await photograph())).statusCode).toBe(409);
  });

  it('does not serve anything that is not a photo key', async () => {
    expect((await app.inject({ url: '/v1/photos/..%2Fsecreto' })).statusCode).toBe(404);
  });
});
