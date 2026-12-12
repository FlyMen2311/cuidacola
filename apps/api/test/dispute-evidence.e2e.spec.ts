import { fileURLToPath } from 'node:url';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import sharp from 'sharp';
import { GenericContainer, type StartedTestContainer, Wait } from 'testcontainers';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { addDays, today } from '../src/modules/bookings/domain/dates.js';
import { type Mail, Mailer } from '../src/modules/identity/application/mailer.port.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';
const accessKey = `GK${'4'.repeat(24)}`;
const secretKey = '5'.repeat(64);

/** A wide JPEG that says where it was taken, as a phone would write it. */
const photograph = (width = 3000, height = 2000) =>
  sharp({ create: { width, height, channels: 3, background: '#c8864a' } })
    .withExif({ IFD0: { Copyright: 'Ana' }, IFD3: { GPSLatitudeRef: 'N' } })
    .jpeg()
    .toBuffer();

describe('dispute evidence', () => {
  let database: StartedPostgreSqlContainer;
  let storage: StartedTestContainer;
  let app: NestFastifyApplication;
  let sql: pg.Client;
  let people = 0;
  const inbox: Mail[] = [];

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
          GARAGE_RPC_SECRET: '6'.repeat(64),
          GARAGE_DEFAULT_ACCESS_KEY: accessKey,
          GARAGE_DEFAULT_SECRET_KEY: secretKey,
          GARAGE_DEFAULT_BUCKET: 'cuidacola',
        })
        .withExposedPorts(3900)
        .withWaitStrategy(Wait.forLogMessage(/S3 API server listening/))
        .start(),
    ]);
    await runMigrations(database.getConnectionUri());
    sql = new pg.Client({ connectionString: database.getConnectionUri() });
    await sql.connect();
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
    await sql?.end();
    await storage?.stop();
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
        remoteAddress: `10.7.${n}.1`,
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
    const upload = (url: string, bytes: Buffer | string, type = 'image/jpeg') =>
      app.inject({
        method: 'POST',
        url: `/v1${url}`,
        headers: { cookie, origin: WEB, 'content-type': type },
        payload: bytes,
      });
    await call('PUT', '/me/profile', {
      firstName: name,
      lastName: 'Secreto',
      postalCode: '46006',
      city: 'Valencia',
      phone: null,
    });
    const { rows } = await sql.query('select id from "user" where email = $1', [email]);
    return { id: rows[0].id as string, email, call, upload };
  }

  type Person = Awaited<ReturnType<typeof person>>;

  /** A paid booking that ended yesterday, with a dispute the owner has opened. */
  async function disputed() {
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
    const id = (
      await owner.call('POST', '/me/bookings', {
        sitterId: sitter.id,
        service: 'walks',
        from: addDays(today(), 3),
        to: addDays(today(), 3),
        petIds: [dog],
        message: null,
      })
    ).json().id as string;
    await sitter.call('PUT', `/me/bookings/${id}/status`, { status: 'accepted' });
    await owner.call('POST', `/me/bookings/${id}/payment`);
    await sql.query('update booking set from_date = $2, to_date = $2 where id = $1', [
      id,
      addDays(today(), -1),
    ]);
    const opened = await owner.call('POST', `/me/bookings/${id}/dispute`, {
      reason: 'no_show',
      description: 'No vino a recoger al perro a la hora.',
    });
    expect(opened.statusCode).toBe(204);
    return { owner, sitter, id };
  }

  const add = (who: Person, id: string, bytes: Buffer | string, type?: string) =>
    who.upload(`/me/bookings/${id}/dispute/photos`, bytes, type);
  const seen = async (who: Person, id: string) =>
    (await who.call('GET', `/me/bookings/${id}/dispute`)).json();
  const fetchPicture = (url: string) => app.inject({ method: 'GET', url });

  it('keeps a picture whole and clean, and serves it only at an address that works', async () => {
    const { owner, id } = await disputed();
    const added = await add(owner, id, await photograph());
    expect(added.statusCode).toBe(201);
    const { url } = added.json();

    const served = await fetchPicture(url);
    expect(served.statusCode).toBe(200);
    expect(served.headers['content-type']).toBe('image/webp');
    expect(served.headers['cache-control']).toBe('private, no-store');
    const meta = await sharp(served.rawPayload).metadata();
    // 3000 x 2000 fits in a box of 1600 without being cropped, and says nothing about where it was.
    expect([meta.format, meta.width, meta.height]).toEqual(['webp', 1600, 1067]);
    expect(meta.exif).toBeUndefined();

    // A tampered or incomplete address, or one for another picture, is a plain 404.
    expect((await fetchPicture(url.replace(/signature=./, 'signature=g'))).statusCode).toBe(404);
    expect((await fetchPicture(url.split('?')[0] as string)).statusCode).toBe(404);
    const [, , , bookingId, rest] = url.split('/');
    expect(
      (
        await fetchPicture(
          url.replace(rest as string, `${crypto.randomUUID()}?${rest?.split('?')[1]}`),
        )
      ).statusCode,
    ).toBe(404);
    expect(bookingId).toBe(id);
  });

  it('is never reachable through the public pictures route', async () => {
    const { owner, id } = await disputed();
    await add(owner, id, await photograph(800, 600));
    const { rows } = await sql.query('select key from dispute_photo where booking_id = $1', [id]);
    const key = rows[0].key as string;
    expect(key.startsWith(`evidence/${id}/`)).toBe(true);
    for (const attempt of [key, encodeURIComponent(key), key.split('/').pop() as string]) {
      expect((await fetchPicture(`/v1/photos/${attempt}`)).statusCode, attempt).toBe(404);
    }
  });

  it('lets each side see the pictures, tells which are theirs, and keeps a limit for each', async () => {
    const { owner, sitter, id } = await disputed();
    for (let n = 0; n < 5; n++) {
      expect((await add(owner, id, await photograph(900, 700))).statusCode, `${n}`).toBe(201);
    }
    const sixth = await add(owner, id, await photograph(900, 700));
    expect(sixth.statusCode).toBe(409);
    expect(sixth.json().detail).toBe('TOO_MANY');
    // The other side has its own five.
    expect((await add(sitter, id, await photograph(900, 700))).statusCode).toBe(201);

    const mine = await seen(owner, id);
    expect(mine).toMatchObject({ canChangeEvidence: true, photoLimit: 5 });
    expect(mine.photos).toHaveLength(6);
    expect(mine.photos.filter((one: { byMe: boolean }) => one.byMe)).toHaveLength(5);
    const theirs = await seen(sitter, id);
    expect(theirs.photos.filter((one: { byMe: boolean }) => one.byMe)).toHaveLength(1);
    // Nothing in the answer reveals where the store keeps them.
    expect(JSON.stringify(mine)).not.toContain('.webp');
    // A refused sixth leaves no file behind.
    const { rows } = await sql.query(
      'select count(*)::int as n from dispute_photo where booking_id = $1',
      [id],
    );
    expect(rows[0].n).toBe(6);
  });

  it('refuses what is not a picture, and anybody who is not part of the booking', async () => {
    const { owner, id } = await disputed();
    const notAnImage = await add(owner, id, Buffer.from('not a picture at all'), 'image/png');
    expect(notAnImage.statusCode).toBe(422);
    const stranger = await person('Luis');
    expect((await add(stranger, id, await photograph(400, 300))).statusCode).toBe(404);
    expect((await stranger.call('DELETE', `/me/bookings/${id}/dispute/photos/x`)).statusCode).toBe(
      404,
    );
    const { rows } = await sql.query(
      'select count(*)::int as n from dispute_photo where booking_id = $1',
      [id],
    );
    expect(rows[0].n).toBe(0);
  });

  it('lets a side take out its own pictures, and only its own', async () => {
    const { owner, sitter, id } = await disputed();
    const mine = (await add(owner, id, await photograph(900, 700))).json();
    const theirs = (await add(sitter, id, await photograph(900, 700))).json();
    expect(
      (await sitter.call('DELETE', `/me/bookings/${id}/dispute/photos/${mine.id}`)).statusCode,
    ).toBe(404);
    expect((await fetchPicture(mine.url)).statusCode).toBe(200);

    expect(
      (await owner.call('DELETE', `/me/bookings/${id}/dispute/photos/${mine.id}`)).statusCode,
    ).toBe(204);
    expect((await fetchPicture(mine.url)).statusCode).toBe(404);
    expect((await fetchPicture(theirs.url)).statusCode).toBe(200);
  });

  it('shows an administrator every picture, and freezes them once it is decided', async () => {
    const { owner, sitter, id } = await disputed();
    const first = (await add(owner, id, await photograph(900, 700))).json();
    await add(sitter, id, await photograph(900, 700));

    const boss = await person('Pablo');
    await sql.query('insert into admin (user_id) values ($1)', [boss.id]);
    const file = (await boss.call('GET', `/admin/disputes/${id}`)).json();
    expect(file.photos.map((one: { from: string }) => one.from).sort()).toEqual([
      'owner',
      'sitter',
    ]);
    for (const one of file.photos) expect((await fetchPicture(one.url)).statusCode).toBe(200);
    // Somebody who is not an administrator gets no picture from the panel.
    expect((await owner.call('GET', `/admin/disputes/${id}`)).statusCode).toBe(404);

    const decided = await boss.call('PUT', `/admin/disputes/${id}/decision`, {
      outcome: 'refund',
      reason: 'Las fotos y el chat prueban que no se presentó.',
    });
    expect(decided.statusCode).toBe(204);
    expect((await add(owner, id, await photograph(400, 300))).statusCode).toBe(409);
    expect(
      (await owner.call('DELETE', `/me/bookings/${id}/dispute/photos/${first.id}`)).statusCode,
    ).toBe(404);
    expect((await seen(owner, id)).canChangeEvidence).toBe(false);
    expect((await fetchPicture(first.url)).statusCode).toBe(200);
  });

  it('lets the other side add pictures only while it can still answer', async () => {
    const { sitter, id } = await disputed();
    await sql.query(
      "update dispute set respond_by = now() - interval '1 minute' where booking_id = $1",
      [id],
    );
    expect((await seen(sitter, id)).canChangeEvidence).toBe(false);
    expect((await add(sitter, id, await photograph(400, 300))).statusCode).toBe(409);
  });
});
