import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import sharp from 'sharp';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { Mailer } from '../src/modules/identity/application/mailer.port.js';
import { PhotoStorage } from '../src/modules/media/application/photo-storage.port.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-larga-y-rara-42';

/** A photo of its own for each colour, with the place where it was taken inside. */
const photograph = (red = 100) =>
  sharp({ create: { width: 1200, height: 800, channels: 3, background: { r: red, g: 90, b: 60 } } })
    .withExif({ IFD3: { GPSLatitudeRef: 'N' } })
    .jpeg()
    .toBuffer();

interface Shown {
  id: string;
  photo: string;
  small: string;
  width: number;
  height: number;
  caption: string | null;
}

describe('the gallery of a sitter', () => {
  let database: StartedPostgreSqlContainer;
  let sql: pg.Client;
  let app: NestFastifyApplication;
  let people = 0;
  const files = new Map<string, Uint8Array>();

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    await runMigrations(database.getConnectionUri());
    sql = new pg.Client({ connectionString: database.getConnectionUri() });
    await sql.connect();
    vi.stubEnv('DATABASE_URL', database.getConnectionUri());
    vi.stubEnv('AUTH_SECRET', 'test-secret-that-is-at-least-32-characters');
    vi.stubEnv('PASSWORD_BREACH_CHECK', 'false');
    vi.stubEnv('API_RATE_LIMIT', 'false');
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Mailer)
      .useValue({ send: async () => undefined })
      .overrideProvider(PhotoStorage)
      .useValue({
        put: async (key: string, bytes: Uint8Array) => void files.set(key, bytes),
        get: async (key: string) => files.get(key) ?? null,
        delete: async (key: string) => void files.delete(key),
      })
      .compile();
    app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    configureApp(app);
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  beforeEach(async () => {
    await sql.query('truncate "user" cascade');
    files.clear();
  });

  afterAll(async () => {
    await app?.close();
    await sql?.end();
    await database?.stop();
    vi.unstubAllEnvs();
  });

  async function person(name = 'Vera') {
    const n = ++people;
    const email = `galeria${n}@example.com`;
    const auth = (path: string, payload: object) =>
      app.inject({
        method: 'POST',
        url: `/v1/auth${path}`,
        headers: { origin: WEB },
        remoteAddress: `10.30.${n}.1`,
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
    const upload = (bytes: Buffer, type = 'image/jpeg') =>
      app.inject({
        method: 'POST',
        url: '/v1/me/gallery',
        headers: { cookie, origin: WEB, 'content-type': type },
        payload: bytes,
      });
    await call('PUT', '/me/profile', {
      firstName: name,
      lastName: 'Soler',
      postalCode: '46006',
      city: 'Valencia',
      phone: null,
    });
    const { rows } = await sql.query('select id from "user" where email = $1', [email]);
    const mine = async () => (await call('GET', '/me/gallery')).json();
    const headers = { cookie, origin: WEB };
    return { id: rows[0].id as string, headers, call, upload, mine };
  }

  async function sitter() {
    const vera = await person();
    await vera.call('PUT', '/me/sitter', { enabled: true });
    const saved = await vera.call('PUT', '/me/sitter-offer', {
      description: 'Cuido perros en casa, con patio y paseos por el río cada tarde.',
      prices: { boarding: 2000, visits: null, walks: null },
      pets: ['dog'],
      dogSizes: ['small'],
      maxPets: 1,
      weekdays: [1, 2, 3, 4, 5, 6, 7],
    });
    expect(saved.statusCode).toBe(200);
    return vera;
  }

  /** Photos that are only rows, when the files do not matter. */
  const fill = (userId: string, count: number) =>
    sql.query(
      `insert into gallery_photo (id, user_id, position, photo_key, width, height)
       select 'p' || n, $1, n, 'p' || n || '.webp', 1600, 1200 from generate_series(0, $2::int - 1) n`,
      [userId, count],
    );

  const page = (id: string) => app.inject({ url: `/v1/sitters/${id}` });
  const ids = (photos: Shown[]) => photos.map((one) => one.id);

  it('shows a photo in the public profile as soon as it is uploaded', async () => {
    const vera = await sitter();
    expect((await page(vera.id)).json().gallery).toEqual([]);
    expect(await vera.mine()).toEqual({ photos: [], max: 8 });

    const added = await vera.upload(await photograph());
    expect(added.statusCode).toBe(201);
    const photo: Shown = added.json();
    expect(photo).toMatchObject({ width: 1200, height: 800, caption: null });
    expect((await vera.mine()).photos).toEqual([photo]);
    // Anyone, without an account.
    expect((await page(vera.id)).json().gallery).toEqual([photo]);

    for (const [url, width] of [
      [photo.photo, 1200],
      [photo.small, 640],
    ] as const) {
      const served = await app.inject({ url });
      expect(served.statusCode).toBe(200);
      const { width: real, exif } = await sharp(served.rawPayload).metadata();
      expect([real, exif]).toEqual([width, undefined]);
    }
  });

  it('keeps the order and the captions, and the first one is the main one', async () => {
    const vera = await sitter();
    for (const red of [10, 120, 240]) await vera.upload(await photograph(red));
    const [one, two, three] = ids((await vera.mine()).photos);
    const saved = await vera.call('PUT', '/me/gallery', [
      { id: three, caption: '  El patio,\n por la tarde ' },
      { id: one, caption: null },
      { id: two, caption: ' ' },
    ] as object);
    expect(saved.statusCode).toBe(204);
    const { gallery } = (await page(vera.id)).json();
    expect(gallery.map(({ id, caption }: Shown) => [id, caption])).toEqual([
      [three, 'El patio, por la tarde'],
      [one, null],
      [two, null],
    ]);
    // The next one goes at the end.
    const added = await vera.upload(await photograph(60));
    expect(ids((await vera.mine()).photos).at(-1)).toBe(added.json().id);
  });

  it('does not save an order made from a screen that is out of date', async () => {
    const vera = await sitter();
    await fill(vera.id, 2);
    const arrange = (photos: { id: string; caption: string | null }[]) =>
      vera.call('PUT', '/me/gallery', photos);
    const late = await arrange([{ id: 'p1', caption: null }]);
    expect([late.statusCode, late.json().detail]).toEqual([409, 'GALLERY_CHANGED']);
    const long = await arrange([
      { id: 'p1', caption: 'a'.repeat(101) },
      { id: 'p0', caption: null },
    ]);
    expect([long.statusCode, long.json().detail]).toEqual([422, 'CAPTION_TOO_LONG']);
    expect(ids((await vera.mine()).photos)).toEqual(['p0', 'p1']);
  });

  it('takes eight, also when two arrive at once', async () => {
    const vera = await sitter();
    await fill(vera.id, 7);
    const both = await Promise.all([
      vera.upload(await photograph(10)),
      vera.upload(await photograph(200)),
    ]);
    expect(both.map((one) => one.statusCode).sort()).toEqual([201, 409]);
    expect(both.find((one) => one.statusCode === 409)?.json().detail).toBe('GALLERY_FULL');
    expect((await vera.mine()).photos).toHaveLength(8);
    // The one that did not fit left no files: there are only the two sizes of the other.
    expect(files.size).toBe(2);
  });

  it('waits for whoever holds the account without holding the profile, which they need too', async () => {
    const vera = await sitter();
    const team = new pg.Client({ connectionString: database.getConnectionUri() });
    await team.connect();
    await team.query('begin');
    await team.query('select id from "user" where id = $1 for update', [vera.id]);
    const uploading = vera.upload(await photograph());
    await vi.waitFor(async () => {
      const waiting = await sql.query('select 1 from pg_locks where not granted');
      expect(waiting.rows.length).toBeGreaterThan(0);
    });
    // Were it held, each would wait for the other and one of them would fail.
    await team.query('select 1 from profile where user_id = $1 for update nowait', [vera.id]);
    await team.query('commit');
    await team.end();
    expect((await uploading).statusCode).toBe(201);
  });

  it('erases a photo with its two files', async () => {
    const vera = await sitter();
    const photo: Shown = (await vera.upload(await photograph())).json();
    expect(files.size).toBe(2);
    expect((await vera.call('DELETE', `/me/gallery/${photo.id}`)).statusCode).toBe(204);
    expect(files.size).toBe(0);
    expect((await app.inject({ url: photo.small })).statusCode).toBe(404);
    expect((await page(vera.id)).json().gallery).toEqual([]);
    expect((await vera.call('DELETE', `/me/gallery/${photo.id}`)).statusCode).toBe(404);
  });

  it('belongs to its sitter: nobody else arranges or erases it', async () => {
    const vera = await sitter();
    await fill(vera.id, 1);
    const leo = await person('Leo');
    expect((await leo.call('DELETE', '/me/gallery/p0')).statusCode).toBe(404);
    const arranged = await leo.call('PUT', '/me/gallery', [{ id: 'p0', caption: 'Mía' }]);
    expect(arranged.statusCode).toBe(409);
    expect(await leo.mine()).toEqual({ photos: [], max: 8 });
    expect((await vera.mine()).photos).toMatchObject([{ id: 'p0', caption: null }]);
    for (const method of ['GET', 'POST', 'PUT'] as const) {
      expect((await app.inject({ method, url: '/v1/me/gallery' })).statusCode).toBe(401);
    }
    expect((await app.inject({ method: 'DELETE', url: '/v1/me/gallery/p0' })).statusCode).toBe(401);
  });

  it('is only for sitters, and waits for them while nobody sees their profile', async () => {
    const leo = await person('Leo');
    const refused = await leo.upload(await photograph());
    expect([refused.statusCode, refused.json().detail]).toEqual([409, 'SITTER_MODE_OFF']);
    expect(files.size).toBe(0);

    const vera = await sitter();
    await fill(vera.id, 2);
    await vera.call('PUT', '/me/sitter', { enabled: false });
    expect((await page(vera.id)).statusCode).toBe(404);
    expect((await vera.mine()).photos).toHaveLength(2);
    await vera.call('PUT', '/me/sitter', { enabled: true });
    expect((await page(vera.id)).json().gallery).toHaveLength(2);

    // Hidden by the team: they can still get their photos ready.
    await sql.query(
      `insert into profile_measure (user_id, hidden_name, hidden_by, hidden_at, hidden_reason)
       values ($1, 'VeraS', 'leo', now(), 'No es su nombre.')`,
      [vera.id],
    );
    expect((await page(vera.id)).statusCode).toBe(404);
    expect((await vera.upload(await photograph())).statusCode).toBe(201);
  });

  it('refuses what is not a picture, is too big or was removed by the team', async () => {
    const vera = await sitter();
    const text = await vera.upload(Buffer.from('hola'));
    expect([text.statusCode, text.json().detail]).toEqual([422, 'NOT_AN_IMAGE']);
    expect((await vera.upload(Buffer.alloc(5 * 1024 * 1024 + 1))).statusCode).toBe(413);

    const bytes = await photograph(30);
    const hash = Buffer.from(await crypto.subtle.digest('SHA-256', bytes)).toString('hex');
    const ban = (table: string, columns: string, values: string) =>
      sql.query(
        `insert into ${table} (user_id, photo_hash, ${columns}) values ($1, $2, ${values})`,
        [vera.id, hash],
      );
    // As a photo of the gallery, and as the photo of the profile.
    for (const [table, columns, values] of [
      ['removed_photo', 'reason, removed_by', "'No es suya.', 'leo'"],
      ['profile_measure', 'photo_by, photo_at, photo_reason', "'leo', now(), 'No es suya.'"],
    ] as const) {
      await ban(table, columns, values);
      const again = await vera.upload(bytes);
      expect([again.statusCode, again.json().detail]).toEqual([422, 'PHOTO_REMOVED']);
      await sql.query(`delete from ${table}`);
    }
    expect((await vera.upload(bytes)).statusCode).toBe(201);
  });

  it.each([
    ['the gallery', '/me/gallery', 'POST'],
    ['the profile', '/me/photo', 'PUT'],
  ] as const)(
    'refuses for %s a photo that the team removes while it is being uploaded',
    async (_, url, method) => {
      const vera = await sitter();
      const bytes = await photograph(60);
      const hash = Buffer.from(await crypto.subtle.digest('SHA-256', bytes)).toString('hex');
      const team = new pg.Client({ connectionString: database.getConnectionUri() });
      await team.connect();
      await team.query('begin');
      // As the decision does: it holds the account and the profile until it is written down.
      await team.query('select id from "user" where id = $1 for update', [vera.id]);
      await team.query('select 1 from profile where user_id = $1 for update', [vera.id]);
      const uploading = app.inject({
        method,
        url: `/v1${url}`,
        headers: { ...vera.headers, 'content-type': 'image/jpeg' },
        payload: bytes,
      });
      await vi.waitFor(async () => {
        const waiting = await sql.query('select 1 from pg_locks where not granted');
        expect(waiting.rows.length).toBeGreaterThan(0);
      });
      await team.query(
        "insert into removed_photo (user_id, photo_hash, reason, removed_by) values ($1, $2, 'No', 'leo')",
        [vera.id, hash],
      );
      await team.query('commit');
      await team.end();
      const answer = await uploading;
      expect([answer.statusCode, answer.json().detail]).toEqual([422, 'PHOTO_REMOVED']);
      expect(files.size).toBe(0);
    },
  );

  it('is not seen while the sitter is suspended, and goes nowhere', async () => {
    const vera = await sitter();
    await fill(vera.id, 2);
    await sql.query(
      `insert into suspension (id, user_id, report_id, reason) values ('s', $1, 'r', 'Estafa')`,
      [vera.id],
    );
    expect((await page(vera.id)).statusCode).toBe(404);
    expect((await sql.query('select id from gallery_photo')).rows).toHaveLength(2);
  });

  it('limits how many are uploaded from one address', async () => {
    const vera = await sitter();
    vi.stubEnv('API_RATE_LIMIT', 'true');
    try {
      const codes: number[] = [];
      for (let n = 0; n < 41; n += 1) codes.push((await vera.upload(Buffer.from('no'))).statusCode);
      expect(new Set(codes.slice(0, 40))).toEqual(new Set([422]));
      expect(codes.at(-1)).toBe(429);
    } finally {
      vi.stubEnv('API_RATE_LIMIT', 'false');
    }
  });

  describe('in the search (spec 020, D2)', () => {
    const search = async (): Promise<{ id: string; home: object | null }[]> =>
      (await app.inject({ url: '/v1/sitters?postalCode=46006' })).json().sitters;
    const listed = () => sql.query("update profile set photo_key = user_id || '.webp'");
    const homeOf = async (id: string) => (await search()).find((one) => one.id === id)?.home;

    it('gives the first photo, small, and nothing when there are none', async () => {
      const vera = await sitter();
      await listed();
      expect(await homeOf(vera.id)).toBeNull();

      for (const red of [10, 120]) await vera.upload(await photograph(red));
      const [one, two]: Shown[] = (await vera.mine()).photos;
      if (!one || !two) throw new Error('two photos were uploaded');
      const home = (photo: Shown) => ({ photo: photo.small, width: 1200, height: 800 });
      expect(await homeOf(vera.id)).toEqual(home(one));

      await vera.call('PUT', '/me/gallery', [
        { id: two.id, caption: 'El patio' },
        { id: one.id, caption: null },
      ] as object);
      expect(await homeOf(vera.id)).toEqual(home(two));

      // Once it is gone, the next one; and once there are none, the face again.
      await vera.call('DELETE', `/me/gallery/${two.id}`);
      expect(await homeOf(vera.id)).toEqual(home(one));
      await vera.call('DELETE', `/me/gallery/${one.id}`);
      expect(await homeOf(vera.id)).toBeNull();
    });

    it('does not change who appears, nor in which order', async () => {
      const vera = await sitter();
      const bea = await sitter();
      await listed();
      const without = (all: { home: object | null }[]) => all.map(({ home: _home, ...one }) => one);
      const before = await search();
      expect(before).toHaveLength(2);
      for (const { id } of [vera, bea]) {
        await fill(id, 8);
        const after = await search();
        // Eight photos are still one sitter.
        expect(without(after)).toEqual(without(before));
        expect(after.filter((one) => one.home).map((one) => one.id)).toEqual([id]);
        await sql.query('delete from gallery_photo');
      }
    });
  });
});
