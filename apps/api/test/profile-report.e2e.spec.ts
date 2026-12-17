import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { type Mail, Mailer } from '../src/modules/identity/application/mailer.port.js';
import { PhotoLibrary } from '../src/modules/media/application/photo-library.js';
import { PhotoStorage } from '../src/modules/media/application/photo-storage.port.js';
import { galleryFiles } from '../src/modules/media/domain/photo.js';
import { ProfileReports } from '../src/modules/profile-reports/application/profile-reports.js';
import { AccountStore } from '../src/modules/profiles/application/account-store.port.js';
import { ReplyReports } from '../src/modules/reviews/application/reply-reports.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('reporting the profile of a sitter', () => {
  let database: StartedPostgreSqlContainer;
  let app: NestFastifyApplication;
  let sql: pg.Client;
  let people = 0;
  const inbox: Mail[] = [];
  const files = new Map<string, Uint8Array>();
  const storage = {
    put: async (key: string, bytes: Uint8Array) => void files.set(key, bytes),
    get: async (key: string) => files.get(key) ?? null,
    delete: async (key: string) => void files.delete(key),
  };

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    await runMigrations(database.getConnectionUri());
    sql = new pg.Client({ connectionString: database.getConnectionUri() });
    await sql.connect();
    vi.stubEnv('DATABASE_URL', database.getConnectionUri());
    vi.stubEnv('AUTH_SECRET', 'test-secret-that-is-at-least-32-characters');
    vi.stubEnv('PASSWORD_BREACH_CHECK', 'false');
    vi.stubEnv('API_RATE_LIMIT', 'true');
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Mailer)
      .useValue({ send: async (mail: Mail) => void inbox.push(mail) })
      .overrideProvider(PhotoStorage)
      .useValue(storage)
      .compile();
    app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    configureApp(app);
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  // Each test looks at who is around, so nobody may be left over from the one before.
  beforeEach(async () => {
    await sql.query('truncate "user" cascade');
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
        remoteAddress: `10.19.${n}.1`,
        payload,
      });
    await auth('/sign-up/email', { email, password, name, acceptTerms: true, isAdult: true });
    await sql.query('update "user" set email_verified = true where email = $1', [email]);
    const signedIn = await auth('/sign-in/email', { email, password });
    const cookie = signedIn.cookies.map((one) => `${one.name}=${one.value}`).join('; ');
    const remoteAddress = `10.19.${n}.2`;
    const call = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload?: object) =>
      app.inject({
        method,
        url: `/v1${url}`,
        headers: { cookie, origin: WEB },
        remoteAddress,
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
    return { id: rows[0].id as string, email, call };
  }

  type Person = Awaited<ReturnType<typeof person>>;

  /** A new photo, as the app leaves it: another file, and the old one gone. */
  async function photo(sitter: Person) {
    const key = `${crypto.randomUUID()}.webp`;
    const { rows } = await sql.query('select photo_key from profile where user_id = $1', [
      sitter.id,
    ]);
    files.delete(rows[0].photo_key);
    files.set(key, new TextEncoder().encode(`picture ${key}`));
    await sql.query('update profile set photo_key = $1 where user_id = $2', [key, sitter.id]);
    return key;
  }

  async function sitterWith(
    name: string,
    prices: { boarding: number | null; visits: null; walks: null },
    weekdays = [1, 2, 3, 4, 5, 6, 7],
  ) {
    const sitter = await person(name);
    await sitter.call('PUT', '/me/sitter', { enabled: true });
    await photo(sitter);
    await sitter.call('PUT', '/me/sitter-offer', {
      description: 'Tengo un patio grande y paso las tardes en casa con ellos.',
      prices,
      pets: ['dog'],
      dogSizes: ['medium'],
      maxPets: 2,
      weekdays,
    });
    return sitter;
  }
  const boarding = (cents: number | null) => ({ boarding: cents, visits: null, walks: null });

  const DESCRIPTION = 'Tengo un patio grande y paso las tardes en casa con ellos.';
  const report = (who: Person, sitter: Person, reason = 'offensive', details?: string) =>
    who.call('POST', `/sitters/${sitter.id}/reports`, { reason, details });
  let visitors = 0;
  const visit = (sitter: Person, payload: object, remoteAddress = `10.29.${++visitors}.1`) =>
    app.inject({
      method: 'POST',
      url: `/v1/sitters/${sitter.id}/reports`,
      headers: { origin: WEB },
      remoteAddress,
      payload,
    });
  const eva = { name: 'Eva', email: 'Eva@Example.com', reason: 'impersonation' };
  const saved = async (sitter: Person) =>
    (
      await sql.query(
        `select report.*, copy.first_name, copy.last_initial, copy.city, copy.description, copy.photo_key
         from text_report report left join profile_copy copy on copy.id = report.copy_id
         where report.sitter_id = $1 order by report.created_at`,
        [sitter.id],
      )
    ).rows;
  const mailTo = (email: string) =>
    inbox.filter((one) => one.to === email && /denuncia/.test(one.subject));
  const write = async (sitter: Person, description: string) => {
    const { offer } = (await sitter.call('GET', '/me/sitter-offer')).json();
    const answer = await sitter.call('PUT', '/me/sitter-offer', { ...offer, description });
    expect(answer.statusCode).toBe(200);
  };

  it('takes one from someone with an account, once while it is open, and nothing happens to the profile', async () => {
    const [vera, pepe] = [await sitterWith('Vera', boarding(2000)), await person('Pepe')];
    expect((await report(pepe, vera)).statusCode).toBe(204);
    const again = await report(pepe, vera, 'danger');
    expect(again.statusCode).toBe(409);
    expect(again.json().detail).toBe('ALREADY_REPORTED');
    expect(await saved(vera)).toMatchObject([
      { reporter_id: pepe.id, email: null, reason: 'offensive', status: 'open' },
    ]);
    expect((await app.inject({ url: `/v1/sitters/${vera.id}` })).statusCode).toBe(200);
    await vi.waitFor(() => expect(mailTo(pepe.email)).toHaveLength(1));
    expect(mailTo(vera.email)).toEqual([]);

    await sql.query("update text_report set status = 'resolved' where sitter_id = $1", [vera.id]);
    expect((await report(pepe, vera, 'danger')).statusCode).toBe(204);
  });

  it('takes one without an account, and confirms it by email without saying whose profile it is', async () => {
    const vera = await sitterWith('Vera', boarding(2000));
    const { email: _, ...nameless } = eva;
    expect((await visit(vera, nameless)).json().detail).toBe('CONTACT_REQUIRED');
    expect((await visit(vera, { ...eva, details: ' Es mi foto ' })).statusCode).toBe(204);
    expect(await saved(vera)).toMatchObject([
      { reporter_id: null, name: 'Eva', email: 'eva@example.com', details: 'Es mi foto' },
    ]);
    await vi.waitFor(() => expect(mailTo('eva@example.com')).toHaveLength(1));
    expect(mailTo('eva@example.com')[0]?.text).not.toMatch(/Vera|Es mi foto/);
    // The same answer the second time, and nothing new.
    expect((await visit(vera, eva)).statusCode).toBe(204);
    expect(await saved(vera)).toHaveLength(1);
  });

  it('keeps what the profile showed, and its photo, although the sitter changes them', async () => {
    const [vera, pepe, luz] = [
      await sitterWith('Vera', boarding(2000)),
      await person('Pepe'),
      await person('Luz'),
    ];
    await report(pepe, vera);
    await visit(vera, eva);
    const [first, second] = await saved(vera);
    // Nothing changed between them: one copy for both.
    expect(second.copy_id).toBe(first.copy_id);
    const picture = files.get(first.photo_key);
    expect(picture).toBeDefined();

    await photo(vera);
    await write(vera, 'Otra presentación muy distinta de la anterior.');
    await report(luz, vera);
    const [before, , after] = await saved(vera);
    expect(before).toMatchObject({
      first_name: 'Vera',
      last_initial: 'S',
      city: 'Valencia',
      description: DESCRIPTION,
    });
    expect(files.get(before.photo_key)).toEqual(picture);
    expect(after.description).toBe('Otra presentación muy distinta de la anterior.');
    expect(after.photo_key).not.toBe(before.photo_key);
    expect(files.get(after.photo_key)).toBeDefined();
  });

  it('never serves the photo of a copy where the public ones are', async () => {
    const vera = await sitterWith('Vera', boarding(2000));
    await visit(vera, eva);
    const [{ photo_key: key }] = await saved(vera);
    for (const address of [key, encodeURIComponent(key)]) {
      const answer = await app.inject({ url: `/v1/photos/${address}` });
      expect(answer.statusCode).toBe(404);
    }
  });

  it('keeps no copy of a report it does not take', async () => {
    const [vera, pepe] = [await sitterWith('Vera', boarding(2000)), await person('Pepe')];
    await report(pepe, vera);
    await photo(vera);
    const before = files.size;
    expect((await report(pepe, vera)).statusCode).toBe(409);
    expect(files.size).toBe(before);
    const copies = await sql.query('select 1 from profile_copy where sitter_id = $1', [vera.id]);
    expect(copies.rowCount).toBe(1);
  });

  it('takes it all the same when the photo cannot be kept', async () => {
    const vera = await sitterWith('Vera', boarding(2000));
    const broken = vi.spyOn(storage, 'put').mockRejectedValueOnce(new Error('full'));
    expect((await visit(vera, eva)).statusCode).toBe(204);
    expect(await saved(vera)).toMatchObject([{ description: DESCRIPTION }]);
    broken.mockRestore();
  });

  it('refuses the own profile, and tells nobody without an account whose address it is', async () => {
    const vera = await sitterWith('Vera', boarding(2000));
    const own = await report(vera, vera);
    expect([own.statusCode, own.json().detail]).toEqual([409, 'OWN_PROFILE']);
    expect((await visit(vera, { ...eva, email: vera.email.toUpperCase() })).statusCode).toBe(204);
    expect(await saved(vera)).toEqual([]);
    expect(mailTo(vera.email)).toEqual([]);
  });

  it('asks what is false, and takes only its own reasons', async () => {
    const vera = await sitterWith('Vera', boarding(2000));
    const missing = await visit(vera, { ...eva, reason: 'false_claims' });
    expect([missing.statusCode, missing.json().detail]).toEqual([422, 'DETAILS_REQUIRED']);
    expect((await visit(vera, { ...eva, reason: 'no_show' })).statusCode).toBe(422);
    expect((await visit(vera, { ...eva, details: 'x'.repeat(1001) })).statusCode).toBe(422);
  });

  it('is only for who can be seen as a sitter', async () => {
    const [owner, off, hidden] = [
      await person('Ana'),
      await sitterWith('Dora', boarding(2000)),
      await sitterWith('Cris', boarding(2000)),
    ];
    await off.call('PUT', '/me/sitter', { enabled: false });
    await sql.query(
      `insert into profile_measure (user_id, hidden_name, hidden_by, hidden_at, hidden_reason)
       values ($1, 'Cris S', 'leo', now(), 'Un insulto.')`,
      [hidden.id],
    );
    for (const one of [owner, off, hidden]) expect((await visit(one, eva)).statusCode).toBe(404);
  });

  it('stops whoever sends too many from one address', async () => {
    const vera = await sitterWith('Vera', boarding(2000));
    const codes: number[] = [];
    for (let i = 0; i < 6; i++) {
      codes.push(
        (await visit(vera, { ...eva, email: `e${i}@example.com` }, '10.8.8.9')).statusCode,
      );
    }
    expect(codes).toEqual([204, 204, 204, 204, 204, 429]);
  });

  it('goes into the data of whoever made it, and away with their account', async () => {
    const [vera, pepe] = [await sitterWith('Vera', boarding(2000)), await person('Pepe')];
    await report(pepe, vera, 'false_claims', 'No es veterinaria');
    expect((await pepe.call('GET', '/me/export')).json()).toMatchObject({
      profileReports: [{ sitterId: vera.id, reason: 'false_claims', details: 'No es veterinaria' }],
      measure: null,
    });
    // Nobody tells the sitter that there is one, let alone whose it is.
    const own = await vera.call('GET', '/me/export');
    expect(own.json()).toMatchObject({ profileReports: [], measure: null });
    expect(own.body).not.toContain(pepe.id);

    expect((await pepe.call('DELETE', '/me')).statusCode).toBe(204);
    expect(await saved(vera)).toEqual([]);
  });

  it('shows the sitter the measure in their data, without who took it', async () => {
    const vera = await sitterWith('Vera', boarding(2000));
    await sql.query(
      `insert into profile_measure
         (user_id, hidden_description, hidden_by, hidden_at, hidden_reason, photo_hash, photo_by, photo_at, photo_reason)
       values ($1, $2, 'quien-decide', now(), 'Dice que es veterinaria', 'huella', 'quien-decide', now(), 'No es ella')`,
      [vera.id, DESCRIPTION],
    );
    const own = await vera.call('GET', '/me/export');
    expect(own.json().measure).toEqual({
      hiddenName: null,
      hiddenDescription: DESCRIPTION,
      hiddenReason: 'Dice que es veterinaria',
      hiddenAt: expect.any(String),
      photoReason: 'No es ella',
      photoAt: expect.any(String),
      gallery: [],
    });
    expect(own.body).not.toContain('quien-decide');
    // Once undone there is nothing left to show.
    await sql.query(
      `update profile_measure set hidden_description = null, hidden_by = null, hidden_at = null,
         hidden_reason = null, photo_hash = null, photo_by = null, photo_at = null, photo_reason = null`,
    );
    expect((await vera.call('GET', '/me/export')).json().measure).toBeNull();
  });

  it('erases every copy and its photo with the account of the sitter', async () => {
    const vera = await sitterWith('Vera', boarding(2000));
    await visit(vera, eva);
    await photo(vera);
    await visit(vera, { ...eva, email: 'otra@example.com' });
    const keys = (await saved(vera)).map((one) => one.photo_key);
    expect(keys.filter((key) => files.has(key))).toHaveLength(2);

    expect((await vera.call('DELETE', '/me')).statusCode).toBe(204);
    expect(keys.filter((key) => files.has(key))).toEqual([]);
    expect((await sql.query('select id from profile_copy')).rows).toEqual([]);
    expect(await saved(vera)).toEqual([]);
  });

  /** Some of the photos of their home, with their two files each. */
  async function home(sitter: Person, ...names: string[]) {
    for (const name of names) {
      const id = `${sitter.id}-${name}`;
      const key = `${crypto.randomUUID()}.webp`;
      for (const file of galleryFiles(key)) files.set(file, Buffer.from(name));
      await sql.query(
        `insert into gallery_photo (id, user_id, position, photo_key, width, height, caption)
         values ($1, $2, (select count(*) from gallery_photo where user_id = $2), $3, 1600, 1200, $4)`,
        [id, sitter.id, key, name],
      );
    }
  }
  const copied = async (): Promise<{ copy_id: string; photo_key: string; caption: string }[]> =>
    (await sql.query('select * from profile_copy_photo order by copy_id, position')).rows;

  it('takes the gallery of the sitter along in their data, and why photos of it were removed', async () => {
    const [vera, luz] = [
      await sitterWith('Vera', boarding(2000)),
      await sitterWith('Luz', boarding(2000)),
    ];
    await home(vera, 'salon', 'patio');
    await home(luz, 'terraza');
    const data = async () => (await vera.call('GET', '/me/export')).json();
    const one = (caption: string) => ({
      photo: expect.stringMatching(/^\/v1\/photos\/[\w-]+\.webp$/),
      caption,
      createdAt: expect.any(String),
    });
    expect((await data()).gallery).toEqual([one('salon'), one('patio')]);
    expect((await data()).measure).toBeNull();

    await sql.query(
      `insert into removed_photo (user_id, photo_hash, reason, removed_by) values
         ($1, 'large', 'Se ve a un menor', 'quien-decide'), ($1, 'small', 'Se ve a un menor', 'quien-decide')`,
      [vera.id],
    );
    const own = await vera.call('GET', '/me/export');
    expect(own.json().measure).toMatchObject({
      hiddenAt: null,
      photoAt: null,
      // Once for each decision, not for each file.
      gallery: [{ reason: 'Se ve a un menor', removedAt: expect.any(String) }],
    });
    expect(own.body).not.toContain('quien-decide');
    expect((await luz.call('GET', '/me/export')).json().measure).toBeNull();
  });

  it('erases every file of the gallery and of its copies with the account, and nobody else’s', async () => {
    const [vera, luz] = [
      await sitterWith('Vera', boarding(2000)),
      await sitterWith('Luz', boarding(2000)),
    ];
    const before = new Set(files.keys());
    await home(vera, 'salon', 'patio');
    await visit(vera, eva);
    await sql.query("delete from gallery_photo where user_id = $1 and caption = 'patio'", [
      vera.id,
    ]);
    await home(vera, 'cocina');
    await visit(vera, { ...eva, email: 'otra@example.com' });
    const hers = [...files.keys()].filter((key) => !before.has(key));
    // The two sizes of three photos and what both copies show: the photo of the profile and the living
    // room only once.
    expect(hers).toHaveLength(6 + 4);
    await home(luz, 'terraza');
    await visit(luz, eva);
    const others = [...files.keys()].filter((key) => !before.has(key) && !hers.includes(key));
    // Taken out by hand here, not by the app, which erases the files too.
    const orphan = hers.filter((key) => !key.startsWith('reported'));
    expect((await vera.call('DELETE', '/me')).statusCode).toBe(204);

    const left = hers.filter((key) => files.has(key));
    expect(left.every((key) => orphan.includes(key))).toBe(true);
    expect(left).toHaveLength(2);
    expect(others.filter((key) => !files.has(key))).toEqual([]);
    expect(await copied()).toHaveLength(1);
    const rows = await sql.query('select user_id from gallery_photo');
    expect(rows.rows).toEqual([{ user_id: luz.id }]);
  });

  it('leaves no copy behind when the sitter goes while a report is being saved', async () => {
    const vera = await sitterWith('Vera', boarding(2000));
    await home(vera, 'salon');
    const before = new Set(files.keys());
    const library = app.get(PhotoLibrary);
    const keep = library.keepReported.bind(library);
    // The report is in, and its files are still to be copied.
    const spy = vi.spyOn(library, 'keepReported').mockImplementation(async (key) => {
      await app.get(AccountStore).erase(vera.id);
      await keep(key);
    });
    expect((await visit(vera, eva)).statusCode).toBe(204);
    spy.mockRestore();
    expect([...files.keys()].filter((key) => !before.has(key))).toEqual([]);
  });

  it('waits for a report that is being saved before saying which files go', async () => {
    const vera = await sitterWith('Vera', boarding(2000));
    const other = new pg.Client({ connectionString: database.getConnectionUri() });
    await other.connect();
    await other.query('begin');
    await other.query(
      `insert into profile_copy (id, sitter_id, first_name, last_initial, city, description, photo_key)
       values ('late', $1, 'Vera', 'S', 'Valencia', '', null)`,
      [vera.id],
    );
    await other.query(
      "insert into profile_copy_photo (copy_id, position, photo_key) values ('late', 0, 'late.webp')",
    );
    const erased = app.get(AccountStore).erase(vera.id);
    await vi.waitFor(async () => {
      const waiting = await sql.query('select 1 from pg_locks where not granted');
      expect(waiting.rows.length).toBeGreaterThan(0);
    });
    await other.query('commit');
    await other.end();
    expect((await erased).photoKeys).toContain('late.webp');
  });

  describe('six months after the decision', () => {
    const resolved = (sitter: Person, ago: string) =>
      sql.query(
        "update text_report set status = 'resolved', updated_at = now() - $2::interval where sitter_id = $1 and status = 'open'",
        [sitter.id, ago],
      );
    const forget = async () => {
      await app.get(ReplyReports).forgetContacts();
      await app.get(ProfileReports).forgetCopies();
    };

    it('erases the contact, the copy and its photo, and keeps the report', async () => {
      const [due, recent, open] = [
        await sitterWith('Vera', boarding(2000)),
        await sitterWith('Luz', boarding(2000)),
        await sitterWith('Ana', boarding(2000)),
      ];
      for (const one of [due, recent, open]) await visit(one, eva);
      const keys = new Map<string, string>();
      for (const one of [due, recent, open]) keys.set(one.id, (await saved(one))[0].photo_key);
      await resolved(due, '6 months 1 day');
      await resolved(recent, '5 months 20 days');
      // Never decided, however long it takes: the team still needs to see it.
      await sql.query(
        "update text_report set created_at = now() - interval '1 year', updated_at = now() - interval '1 year' where sitter_id = $1",
        [open.id],
      );

      await forget();
      expect(await saved(due)).toMatchObject([
        { name: null, email: null, reason: 'impersonation', copy_id: null },
      ]);
      expect(files.has(keys.get(due.id) as string)).toBe(false);
      for (const one of [recent, open]) {
        expect(await saved(one)).toMatchObject([
          { email: 'eva@example.com', description: DESCRIPTION, photo_key: keys.get(one.id) },
        ]);
        expect(files.has(keys.get(one.id) as string)).toBe(true);
      }
    });

    it('waits for the last decision about the same copy', async () => {
      const vera = await sitterWith('Vera', boarding(2000));
      await visit(vera, eva);
      await resolved(vera, '7 months');
      await visit(vera, { ...eva, email: 'otra@example.com' });
      const [first, second] = await saved(vera);
      expect(second.copy_id).toBe(first.copy_id);
      await forget();
      expect((await saved(vera))[1].copy_id).toBe(first.copy_id);
      await resolved(vera, '1 month');
      await forget();
      expect((await saved(vera))[1].copy_id).toBe(first.copy_id);
      expect(files.has(first.photo_key)).toBe(true);
    });

    it('erases the gallery of the copy, except what another copy still shows', async () => {
      const vera = await sitterWith('Vera', boarding(2000));
      await home(vera, 'salon', 'patio');
      await visit(vera, eva);
      const [salon, patio] = await copied();
      await resolved(vera, '7 months');
      await sql.query("delete from gallery_photo where caption = 'patio'");
      await visit(vera, { ...eva, email: 'otra@example.com' });
      const [profilePhoto] = (await saved(vera)).map((one) => one.photo_key);

      await forget();
      expect((await copied()).map((one) => one.photo_key)).toEqual([salon?.photo_key]);
      expect(files.has(patio?.photo_key as string)).toBe(false);
      expect(files.has(salon?.photo_key as string)).toBe(true);
      expect(files.has(profilePhoto)).toBe(true);

      await resolved(vera, '7 months');
      await forget();
      expect(await copied()).toEqual([]);
      expect(files.has(salon?.photo_key as string)).toBe(false);
      // What the profile shows now is not a copy.
      expect((await vera.call('GET', '/me/gallery')).json().photos).toHaveLength(1);
    });

    it('leaves the photo that a newer copy still shows', async () => {
      const vera = await sitterWith('Vera', boarding(2000));
      await visit(vera, eva);
      await resolved(vera, '7 months');
      await write(vera, 'Otra presentación muy distinta de la anterior.');
      await visit(vera, { ...eva, email: 'otra@example.com' });
      const [old, newer] = await saved(vera);
      expect(newer.photo_key).toBe(old.photo_key);
      await forget();
      const [after, kept] = await saved(vera);
      expect(after.copy_id).toBeNull();
      expect(kept.copy_id).toBe(newer.copy_id);
      expect(files.has(newer.photo_key)).toBe(true);
    });
  });
});
