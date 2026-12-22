import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { type Mail, Mailer } from '../src/modules/identity/application/mailer.port.js';
import { ImageProcessor } from '../src/modules/media/application/image-processor.port.js';
import { PhotoStorage } from '../src/modules/media/application/photo-storage.port.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('deciding about a reported profile', () => {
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
      .overrideProvider(ImageProcessor)
      // Always the same file from the same picture, as the real one does.
      .useValue({
        toAvatar: async (bytes: Uint8Array) => Buffer.concat([Buffer.from('clean '), bytes]),
        toGallery: async (bytes: Uint8Array) => ({
          large: Buffer.concat([Buffer.from('large '), bytes]),
          small: Buffer.concat([Buffer.from('small '), bytes]),
          width: 1600,
          height: 1200,
        }),
      })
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
        remoteAddress: `10.20.${n}.1`,
        payload,
      });
    await auth('/sign-up/email', { email, password, name, acceptTerms: true, isAdult: true });
    await sql.query('update "user" set email_verified = true where email = $1', [email]);
    const signedIn = await auth('/sign-in/email', { email, password });
    const cookie = signedIn.cookies.map((one) => `${one.name}=${one.value}`).join('; ');
    const remoteAddress = `10.20.${n}.2`;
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
    return { id: rows[0].id as string, email, cookie, call };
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
  const visit = (sitter: Person, payload: object, remoteAddress = `10.30.${++visitors}.1`) =>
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
  const _mailTo = (email: string) =>
    inbox.filter((one) => one.to === email && /denuncia/.test(one.subject));
  const write = async (sitter: Person, description: string) => {
    const { offer } = (await sitter.call('GET', '/me/sitter-offer')).json();
    const answer = await sitter.call('PUT', '/me/sitter-offer', { ...offer, description });
    expect(answer.statusCode).toBe(200);
  };

  async function admin(name: string) {
    const one = await person(name);
    await sql.query('insert into admin (user_id) values ($1)', [one.id]);
    return one;
  }
  const queue = async (who: Person) => (await who.call('GET', '/admin/profile-reports')).json();
  const file = (who: Person, sitter: Person) =>
    who.call('GET', `/admin/profile-reports/${sitter.id}`);
  const why = 'Enseña un teléfono en la presentación.';
  const decide = async (who: Person, sitter: Person, outcomes: string[], more: object = {}) => {
    const { version } = (await file(who, sitter)).json();
    const hide = outcomes.includes('hidden') ? { hide: ['description'] } : {};
    const payload = { outcomes, reason: why, version, ...hide, ...more };
    return who.call('PUT', `/admin/sitters/${sitter.id}/decision`, payload);
  };
  const seen = async (sitter: Person) =>
    (await app.inject({ url: `/v1/sitters/${sitter.id}` })).statusCode === 200;
  const upload = (who: Person, bytes: Uint8Array) =>
    app.inject({
      method: 'PUT',
      url: '/v1/me/photo',
      headers: { cookie: who.cookie, origin: WEB, 'content-type': 'image/webp' },
      payload: Buffer.from(bytes),
    });
  const photoKey = async (sitter: Person) =>
    (await sql.query('select photo_key from profile where user_id = $1', [sitter.id])).rows[0]
      .photo_key as string | null;

  async function reported() {
    const vera = await sitterWith('Vera', boarding(2000));
    await visit(vera, eva);
    return vera;
  }

  it('is not there for someone who is not an administrator', async () => {
    const [vera, pepe] = [await reported(), await person('Pepe')];
    const [{ copy_id: copy }] = await saved(vera);
    for (const url of [
      '/admin/profile-reports',
      `/admin/profile-reports/${vera.id}`,
      `/admin/profile-copies/${copy}/photo`,
    ]) {
      expect((await pepe.call('GET', url)).statusCode).toBe(404);
    }
    const body = { outcomes: ['kept'], reason: why, version: 'x' };
    const answer = await pepe.call('PUT', `/admin/sitters/${vera.id}/decision`, body);
    expect(answer.statusCode).toBe(404);
  });

  it('lists what waits, the oldest first, and marks what is late', async () => {
    const [leo, vera, dora] = [await admin('Leo'), await reported(), await reported()];
    await visit(vera, { ...eva, email: 'luz@example.com' });
    await sql.query(
      "update text_report set created_at = now() - interval '3 days' where sitter_id = $1 and email = 'luz@example.com'",
      [vera.id],
    );
    const { open } = await queue(leo);
    const ours = open.filter((one: { sitterId: string }) =>
      [vera.id, dora.id].includes(one.sitterId),
    );
    expect(ours).toMatchObject([
      { sitterId: vera.id, firstName: 'Vera', lastInitial: 'S', reports: 2, overdue: true },
      { sitterId: dora.id, reports: 1, overdue: false },
    ]);
  });

  it('shows how it was when it was reported and how it is now, and not who reported it', async () => {
    const [leo, vera] = [await admin('Leo'), await reported()];
    await write(vera, 'Otra presentación muy distinta de la anterior.');
    const shown = (await file(leo, vera)).json();
    expect(shown).toMatchObject({
      now: { firstName: 'Vera', description: 'Otra presentación muy distinta de la anterior.' },
      visible: true,
      copies: [{ firstName: 'Vera', lastInitial: 'S', description: DESCRIPTION, hasPhoto: true }],
      reports: [{ reason: 'impersonation', withAccount: false, open: true }],
      measure: { hidden: [], photoRemoved: false },
      decisions: [],
      options: ['kept', 'photo_removed', 'hidden', 'suspended'],
      conflict: false,
    });
    expect(shown.reports[0].copyId).toBe(shown.copies[0].id);
    expect(JSON.stringify(shown)).not.toMatch(/eva@|Eva/);

    const picture = await leo.call('GET', `/admin/profile-copies/${shown.copies[0].id}/photo`);
    expect(picture.statusCode).toBe(200);
    expect(picture.headers['cache-control']).toBe('private, no-store');
    expect(picture.rawPayload.toString()).toMatch(/^picture/);
    expect((await leo.call('GET', '/admin/profile-copies/nope/photo')).statusCode).toBe(404);
    expect((await leo.call('GET', '/admin/profile-reports/nobody')).statusCode).toBe(404);
  });

  it('keeps it: closes every report, and a later one opens it again', async () => {
    const [leo, vera, pepe] = [await admin('Leo'), await reported(), await person('Pepe')];
    await report(pepe, vera);
    expect((await decide(leo, vera, ['kept'])).statusCode).toBe(204);
    expect((await saved(vera)).map((one) => one.status)).toEqual(['resolved', 'resolved']);
    expect(await seen(vera)).toBe(true);
    expect((await decide(leo, vera, ['kept'])).json().detail).toBe('ALREADY_DECIDED');
    expect((await file(leo, vera)).json()).toMatchObject({
      decisions: [{ outcome: 'kept', reason: why, byMe: true }],
      options: [],
      conflict: false,
    });
    await report(pepe, vera, 'danger');
    expect((await file(leo, vera)).json().options).toContain('kept');
  });

  it('hides it until it is corrected, and says in the panel that it was', async () => {
    const [leo, vera] = [await admin('Leo'), await reported()];
    expect((await decide(leo, vera, ['hidden'])).statusCode).toBe(204);
    expect(await seen(vera)).toBe(false);
    const measured = async () =>
      (await queue(leo)).measured.find((one: { sitterId: string }) => one.sitterId === vera.id);
    expect(await measured()).toMatchObject({ hidden: ['description'], corrected: false });

    await write(vera, 'Ahora sin ningún teléfono en la presentación.');
    expect(await seen(vera)).toBe(true);
    expect(await measured()).toMatchObject({ hidden: [], corrected: true });
    // Going back to the old words hides it again.
    await write(vera, DESCRIPTION);
    expect(await seen(vera)).toBe(false);
  });

  it('adds what is wrong to what was already hidden, with both reasons', async () => {
    const [leo, vera] = [await admin('Leo'), await reported()];
    await decide(leo, vera, ['hidden']);
    await sql.query(
      "insert into text_report (id, sitter_id, reason, name, email) values ($1, $2, 'other', 'Luz', 'luz@example.com')",
      [crypto.randomUUID(), vera.id],
    );
    const again = await decide(leo, vera, ['hidden']);
    expect(again.json().detail).toBe('ALREADY_DECIDED');
    const other = 'El nombre es un insulto en otra lengua.';
    const added = await decide(leo, vera, ['hidden'], { hide: ['name'], reason: other });
    expect(added.statusCode).toBe(204);
    const { rows } = await sql.query('select * from profile_measure where user_id = $1', [vera.id]);
    expect(rows[0]).toMatchObject({ hidden_name: 'Vera S', hidden_description: DESCRIPTION });
    expect(rows[0].hidden_reason).toContain(why);
    expect(rows[0].hidden_reason).toContain(other);
  });

  it('removes the photo, which is out of the search until there is another one', async () => {
    const [leo, vera] = [await admin('Leo'), await reported()];
    const key = (await photoKey(vera)) as string;
    const picture = files.get(key) as Uint8Array;
    expect((await decide(leo, vera, ['photo_removed'])).statusCode).toBe(204);
    expect(await photoKey(vera)).toBeNull();
    expect(files.has(key)).toBe(false);
    expect((await file(leo, vera)).json()).toMatchObject({
      now: { photo: null },
      measure: { hidden: [], photoRemoved: true },
    });

    const same = await upload(vera, picture);
    expect([same.statusCode, same.json().detail]).toEqual([422, 'PHOTO_REMOVED']);
    expect((await upload(vera, Buffer.from('another picture'))).statusCode).toBe(200);
    const mine = (await queue(leo)).measured.find(
      (one: { sitterId: string }) => one.sitterId === vera.id,
    );
    expect(mine).toMatchObject({ photoRemoved: true, corrected: true });
  });

  it('knows the removed photo from the original file too', async () => {
    const [leo, vera] = [await admin('Leo'), await sitterWith('Vera', boarding(2000))];
    const original = Buffer.from('as it came from the phone');
    expect((await upload(vera, original)).statusCode).toBe(200);
    await visit(vera, eva);
    await decide(leo, vera, ['photo_removed']);
    expect((await upload(vera, original)).json().detail).toBe('PHOTO_REMOVED');
  });

  it('keeps the removed photo for the team, also when it is not the one reported', async () => {
    const [leo, vera] = [await admin('Leo'), await reported()];
    const key = await photo(vera);
    const picture = files.get(key);
    await decide(leo, vera, ['photo_removed']);
    const { copies } = (await file(leo, vera)).json();
    expect(copies).toHaveLength(2);
    const kept = await leo.call('GET', `/admin/profile-copies/${copies[1].id}/photo`);
    expect(kept.rawPayload).toEqual(Buffer.from(picture as Uint8Array));
  });

  it('takes the two measures at once, and leaves a line for each', async () => {
    const [leo, vera] = [await admin('Leo'), await reported()];
    expect((await decide(leo, vera, ['hidden', 'photo_removed'])).statusCode).toBe(204);
    const { decisions, measure } = (await file(leo, vera)).json();
    expect(decisions.map((one: { outcome: string }) => one.outcome).sort()).toEqual([
      'hidden',
      'photo_removed',
    ]);
    expect(measure).toEqual({
      hidden: ['description'],
      photoRemoved: true,
      galleryRemoved: false,
    });
  });

  it('decides only on what was looked at', async () => {
    const [leo, vera] = [await admin('Leo'), await reported()];
    const { version } = (await file(leo, vera)).json();
    const key = await photo(vera);
    const late = await decide(leo, vera, ['photo_removed'], { version });
    expect([late.statusCode, late.json().detail]).toEqual([409, 'PROFILE_CHANGED']);
    expect(await photoKey(vera)).toBe(key);
    expect(files.has(key)).toBe(true);
    expect((await saved(vera))[0].status).toBe('open');
  });

  it('is undone by another administrator, and the photo does not come back by itself', async () => {
    const [leo, mar, vera] = [await admin('Leo'), await admin('Mar'), await reported()];
    const picture = files.get((await photoKey(vera)) as string) as Uint8Array;
    await decide(leo, vera, ['hidden', 'photo_removed']);
    const own = await decide(leo, vera, ['restored']);
    expect([own.statusCode, own.json().detail]).toEqual([403, 'CONFLICT_OF_INTEREST']);
    expect((await file(leo, vera)).json()).toMatchObject({ options: [], conflict: true });
    expect((await file(mar, vera)).json().options).toEqual(['restored']);
    expect((await decide(mar, vera, ['restored'])).statusCode).toBe(204);
    expect(await seen(vera)).toBe(true);
    expect(await photoKey(vera)).toBeNull();
    expect((await upload(vera, picture)).statusCode).toBe(200);
  });

  it('is not for whoever reported it, had a booking with them or is the sitter', async () => {
    const [vera, one, two] = [await reported(), await admin('Uno'), await admin('Dos')];
    await report(one, vera);
    await sql.query(
      `insert into booking (id, owner_id, sitter_id, service, from_date, to_date, status, unit_cents, total_cents, pets)
       select $1, $2, $3, 'boarding', current_date, current_date, 'cancelled', 1000, 1000, '[]'`,
      [crypto.randomUUID(), two.id, vera.id],
    );
    await sql.query('insert into admin (user_id) values ($1)', [vera.id]);
    for (const who of [one, two, vera]) {
      expect((await file(who, vera)).json()).toMatchObject({ options: [], conflict: true });
      expect((await decide(who, vera, ['kept'])).statusCode).toBe(403);
    }
  });

  it('asks for a reason and for what is wrong, and refuses what does not go together', async () => {
    const [leo, vera] = [await admin('Leo'), await reported()];
    const answers = [
      await decide(leo, vera, ['kept'], { reason: 'No' }),
      await decide(leo, vera, ['hidden'], { hide: [] }),
      await decide(leo, vera, ['kept', 'hidden']),
      await decide(leo, vera, []),
    ];
    expect(answers.map((one) => one.statusCode)).toEqual([422, 422, 422, 422]);
    expect((await saved(vera))[0].status).toBe('open');
  });

  it('suspends the sitter with all that a suspension does, and lets them ask for a review', async () => {
    const [leo, mar, vera] = [await admin('Leo'), await admin('Mar'), await reported()];
    const ana = await person('Ana');
    const booking = crypto.randomUUID();
    await sql.query(
      `insert into booking (id, owner_id, sitter_id, service, from_date, to_date, status, unit_cents, total_cents, pets)
       values ($1, $2, $3, 'boarding', current_date + 5, current_date + 6, 'accepted', 1000, 1000, '[]')`,
      [booking, ana.id, vera.id],
    );
    expect((await file(leo, vera)).json()).toMatchObject({ suspension: null });
    expect((await decide(leo, vera, ['suspended'])).statusCode).toBe(204);

    expect((await vera.call('GET', '/me')).statusCode).toBe(401);
    expect(await seen(vera)).toBe(false);
    const { rows } = await sql.query('select * from booking where id = $1', [booking]);
    expect(rows[0]).toMatchObject({
      status: 'cancelled',
      cancelled_by: 'sitter',
      refund_cents: 1000,
    });
    expect((await saved(vera))[0].status).toBe('resolved');
    expect((await file(leo, vera)).json()).toMatchObject({
      visible: false,
      suspension: { until: null },
      decisions: [{ outcome: 'suspended', reason: why }],
    });
    const { measured } = await queue(leo);
    expect(measured.find((one: { sitterId: string }) => one.sitterId === vera.id)).toMatchObject({
      suspended: true,
      corrected: false,
    });

    const told = () => inbox.find((one) => one.to === vera.email && /suspendida/.test(one.subject));
    await vi.waitFor(() => expect(told()?.text).toContain(why));
    await vi.waitFor(() =>
      expect(inbox.some((one) => one.to === ana.email && /cancel/i.test(one.subject))).toBe(true),
    );
    const token = told()?.text.match(/appeal\?token=([^\s]+)/)?.[1];
    const asked = await app.inject({
      method: 'POST',
      url: `/v1/appeals/${token}`,
      headers: { origin: WEB },
      remoteAddress: '10.20.250.1',
      payload: { statement: 'La ficha no dice nada de eso, miradla otra vez.' },
    });
    expect(asked.statusCode).toBe(204);

    const { appeals } = (await mar.call('GET', '/admin/appeals')).json();
    const { id } = appeals[0];
    expect((await leo.call('GET', `/admin/appeals/${id}`)).json()).toMatchObject({ mine: true });
    expect((await mar.call('GET', `/admin/appeals/${id}`)).json()).toMatchObject({
      mine: false,
      reportedProfileId: vera.id,
    });
    const verdict = { outcome: 'lifted', reason: 'La presentación no enseña ningún teléfono.' };
    const review = (who: Person) => who.call('PUT', `/admin/appeals/${id}/decision`, verdict);
    expect((await review(leo)).json().detail).toBe('CONFLICT_OF_INTEREST');
    expect((await review(mar)).statusCode).toBe(204);
    expect(await seen(vera)).toBe(true);
    expect((await file(leo, vera)).json()).toMatchObject({ suspension: null });
    expect(
      (await queue(leo)).measured.some((one: { sitterId: string }) => one.sitterId === vera.id),
    ).toBe(false);
  });

  it('suspends until a date, only one that makes sense and only to suspend', async () => {
    const [leo, vera] = [await admin('Leo'), await reported()];
    const day = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
    for (const [outcome, until] of [
      ['suspended', day(-1)],
      ['suspended', day(400)],
      ['kept', day(3)],
    ] as const) {
      const answer = await decide(leo, vera, [outcome], { until });
      expect([answer.statusCode, answer.json().detail]).toEqual([422, 'BAD_DATE']);
    }
    const until = day(7);
    expect((await decide(leo, vera, ['suspended'], { until })).statusCode).toBe(204);
    expect((await file(leo, vera)).json().suspension.until).toBe(until);
    // It is lifted as any other.
    const { suspension } = (await file(leo, vera)).json();
    await sql.query(
      "insert into text_report (id, sitter_id, reason, name, email) values ($1, $2, 'other', 'Luz', 'luz@example.com')",
      [crypto.randomUUID(), vera.id],
    );
    expect((await file(leo, vera)).json().options).not.toContain('suspended');
    expect((await decide(leo, vera, ['suspended'])).json().detail).toBe('ALREADY_DECIDED');
    const lifted = await leo.call('PUT', `/admin/suspensions/${suspension.id}/lift`, {
      reason: 'Ha quitado el teléfono de su ficha.',
    });
    expect(lifted.statusCode).toBe(204);
    expect(await seen(vera)).toBe(true);
  });

  /** The email about a decision that this address got last, waiting for it to arrive. */
  async function told(email: string, subject: RegExp) {
    const found = () => inbox.filter((one) => one.to === email && subject.test(one.subject)).at(-1);
    await vi.waitFor(() => expect(found()).toBeDefined());
    return found()?.text as string;
  }
  const about = (email: string) =>
    inbox.filter((one) => one.to === email && /ficha|foto/.test(one.subject));
  /** Someone new each time, so that an email can only be of this test. */
  async function reportedBy() {
    const email = `${crypto.randomUUID()}@example.com`;
    const vera = await sitterWith('Vera', boarding(2000));
    await visit(vera, { ...eva, email });
    return { vera, email };
  }

  it('tells whoever reported it what was decided, and the sitter nothing if it stays', async () => {
    const [leo, pepe, { vera, email }] = [
      await admin('Leo'),
      await person('Pepe'),
      await reportedBy(),
    ];
    await report(pepe, vera);
    // Also without their account, with the same email: one answer is enough.
    await visit(vera, { ...eva, email: pepe.email });
    await decide(leo, vera, ['kept']);
    const text = await told(email, /Mantenemos la ficha/);
    expect(text).toContain(why);
    expect(text).not.toMatch(/Vera|Eva/);
    await told(pepe.email, /Mantenemos la ficha/);
    expect(about(pepe.email)).toHaveLength(1);
    expect(about(vera.email)).toEqual([]);
  });

  it('tells the sitter what to change and why, how to ask for a review, and not who reported it', async () => {
    const [leo, { vera, email }] = [await admin('Leo'), await reportedBy()];
    await decide(leo, vera, ['hidden', 'photo_removed'], { hide: ['name', 'description'] });
    const text = await told(vera.email, /ficha/);
    expect(text).toContain(why);
    expect(text).toMatch(/tu nombre y tu presentación/);
    expect(text).toMatch(/otra foto/);
    expect(text).toMatch(/otra persona del equipo/);
    expect(text).toContain(`${WEB}/account`);
    expect(text).not.toMatch(/Eva|example\.com/);
    expect(about(vera.email)).toHaveLength(1);
    expect(await told(email, /Hemos ocultado la ficha/)).toMatch(/foto/);
  });

  it('reminds the sitter of what they still had to change, with both reasons', async () => {
    const [leo, { vera }] = [await admin('Leo'), await reportedBy()];
    await decide(leo, vera, ['hidden']);
    await visit(vera, eva);
    await sql.query(
      "insert into text_report (id, sitter_id, reason, name, email) values ($1, $2, 'other', 'Luz', 'luz@example.com')",
      [crypto.randomUUID(), vera.id],
    );
    const reason = 'El nombre es un insulto en otra lengua.';
    await decide(leo, vera, ['hidden'], { hide: ['name'], reason });
    await vi.waitFor(() => expect(about(vera.email)).toHaveLength(2));
    const text = about(vera.email)[1]?.text;
    expect(text).toMatch(/tu nombre y tu presentación/);
    expect(text).toContain(why);
    expect(text).toContain(reason);
  });

  it('tells of an undone measure only those it was about, and that the photo does not come back', async () => {
    const [leo, mar, { vera, email }] = [
      await admin('Leo'),
      await admin('Mar'),
      await reportedBy(),
    ];
    await decide(leo, vera, ['kept']);
    const later = `${crypto.randomUUID()}@example.com`;
    await visit(vera, { ...eva, email: later });
    await decide(leo, vera, ['photo_removed']);
    expect(await told(vera.email, /retirado tu foto/)).toContain(why);
    await decide(mar, vera, ['restored']);
    expect(await told(later, /quitado la medida/)).toBeDefined();
    const text = await told(vera.email, /quitado la medida/);
    expect(text).toMatch(/no vuelve sola/);
    expect(text).not.toMatch(/otra persona del equipo lo/);
    // Theirs ended with the profile as it was.
    expect(about(email)).toHaveLength(1);
  });

  it('tells whoever reported it that the sitter cannot go on, and not the details', async () => {
    const [leo, { vera, email }] = [await admin('Leo'), await reportedBy()];
    await decide(leo, vera, ['suspended']);
    const text = await told(email, /Hemos actuado/);
    expect(text).not.toContain(why);
    // The sitter gets only the one of the suspension.
    await told(vera.email, /suspendida/);
    expect(about(vera.email)).toEqual([]);
  });

  it('tells the sitter in their account what to change, until they do', async () => {
    const [leo, { vera }] = [await admin('Leo'), await reportedBy()];
    const measure = async () => (await vera.call('GET', '/me')).json().measure;
    expect(await measure()).toBeNull();
    await decide(leo, vera, ['hidden', 'photo_removed']);
    expect(await measure()).toEqual({
      hidden: ['description'],
      photo: true,
      reasons: [why],
      gallery: [],
    });
    await upload(vera, Buffer.from('another picture'));
    expect(await measure()).toEqual({
      hidden: ['description'],
      photo: false,
      reasons: [why],
      gallery: [],
    });
    await write(vera, 'Ahora sin ningún teléfono en la presentación.');
    expect(await measure()).toBeNull();
  });

  describe('with a gallery (spec 019)', () => {
    const picture = (name: string) => Buffer.from(`${name} as it was taken`);
    let adds = 0;
    // From an address of their own: there is a limit of uploads for each.
    const add = (who: Person, name: string) =>
      app.inject({
        method: 'POST',
        url: '/v1/me/gallery',
        remoteAddress: `10.40.${++adds}.1`,
        headers: { cookie: who.cookie, origin: WEB, 'content-type': 'image/jpeg' },
        payload: picture(name),
      });
    interface Photo {
      id: string;
      photo: string;
      small: string;
      caption: string | null;
    }
    const gallery = async (who: Person): Promise<Photo[]> =>
      (await who.call('GET', '/me/gallery')).json().photos;
    const keyOf = (path: string) => path.split('/').at(-1) as string;
    const publicGallery = async (sitter: Person): Promise<Photo[]> =>
      (await app.inject({ url: `/v1/sitters/${sitter.id}` })).json().gallery;

    /** Five photos, the first two with a description, and a report by someone new. */
    async function reportedHome() {
      const email = `${crypto.randomUUID()}@example.com`;
      const vera = await sitterWith('Vera', boarding(2000));
      for (const name of ['salon', 'patio', 'cocina', 'cama', 'parque']) {
        expect((await add(vera, name)).statusCode).toBe(201);
      }
      const photos = await gallery(vera);
      const captions = ['El salón', 'El patio'];
      await vera.call(
        'PUT',
        '/me/gallery',
        photos.map(({ id }, n) => ({ id, caption: captions[n] ?? null })),
      );
      expect((await visit(vera, { ...eva, email })).statusCode).toBeLessThan(300);
      return { vera, email, photos: await gallery(vera) };
    }

    it('keeps the gallery as it was reported, whatever the sitter does later', async () => {
      const [leo, { vera, photos }] = [await admin('Leo'), await reportedHome()];
      await vera.call('DELETE', `/me/gallery/${photos[0]?.id}`);
      const shown = (await file(leo, vera)).json();
      expect(shown.now.gallery.map((one: Photo) => one.id)).toEqual(
        photos.slice(1).map((one) => one.id),
      );
      const [copy] = shown.copies;
      expect(copy.gallery).toEqual([
        { position: 0, caption: 'El salón', id: null },
        { position: 1, caption: 'El patio', id: photos[1]?.id },
        { position: 2, caption: null, id: photos[2]?.id },
        { position: 3, caption: null, id: photos[3]?.id },
        { position: 4, caption: null, id: photos[4]?.id },
      ]);
      const url = `/admin/profile-copies/${copy.id}/gallery/0`;
      const kept = await leo.call('GET', url);
      expect(kept.statusCode).toBe(200);
      expect(kept.headers['cache-control']).toBe('private, no-store');
      expect(kept.rawPayload.toString()).toBe('large salon as it was taken');
      expect((await vera.call('GET', url)).statusCode).toBe(404);
      for (const other of ['9', '-1', 'x', '1.5', '99999999999']) {
        const answer = await leo.call('GET', `/admin/profile-copies/${copy.id}/gallery/${other}`);
        expect(answer.statusCode, other).toBe(404);
      }
    });

    it('shares a copy while the gallery is the same, and not when it changes', async () => {
      const { vera, photos } = await reportedHome();
      const copies = async () =>
        new Set((await saved(vera)).map((one: { copy_id: string }) => one.copy_id)).size;
      await visit(vera, { ...eva, email: 'luz@example.com' });
      expect(await copies()).toBe(1);
      await vera.call(
        'PUT',
        '/me/gallery',
        photos.map(({ id }, n) => ({ id, caption: n === 0 ? 'Otra cosa' : null })),
      );
      await visit(vera, { ...eva, email: 'pau@example.com' });
      expect(await copies()).toBe(2);
    });

    it('shows the next one in the search when the first is removed (spec 020)', async () => {
      const [leo, { vera, photos }] = [await admin('Leo'), await reportedHome()];
      await sql.query("update profile set photo_key = 'cara.webp' where user_id = $1", [vera.id]);
      const home = async () =>
        (await app.inject({ url: '/v1/sitters?postalCode=46006' }))
          .json()
          .sitters.find((one: { id: string }) => one.id === vera.id).home.photo;
      const [salon, patio] = photos as [Photo, Photo];
      expect(await home()).toBe(salon.small);
      const decided = await decide(leo, vera, ['gallery_removed'], { photos: [salon.id] });
      expect(decided.statusCode).toBe(204);
      expect(await home()).toBe(patio.small);
    });

    it('removes only the ones that are wrong, and the profile is still seen', async () => {
      const [leo, { vera, email, photos }] = [await admin('Leo'), await reportedHome()];
      const [, patio, , cama] = photos as [Photo, Photo, Photo, Photo, Photo];
      const chosen = { photos: [patio.id, cama.id] };
      expect((await file(leo, vera)).json().options).toContain('gallery_removed');
      expect((await decide(leo, vera, ['gallery_removed'], chosen)).statusCode).toBe(204);

      expect(await seen(vera)).toBe(true);
      expect((await publicGallery(vera)).map((one) => one.id)).toEqual(
        photos.filter((one) => one !== patio && one !== cama).map((one) => one.id),
      );
      for (const one of [patio, cama]) {
        expect(files.has(keyOf(one.photo))).toBe(false);
        expect(files.has(keyOf(one.small))).toBe(false);
        // The team keeps a private one, to look again if the sitter asks for it.
        expect(files.has(`reported/${keyOf(one.photo)}`)).toBe(true);
      }
      const { measure, decisions } = (await file(leo, vera)).json();
      expect(measure).toEqual({ hidden: [], photoRemoved: false, galleryRemoved: true });
      expect(decisions).toMatchObject([{ outcome: 'gallery_removed', reason: why }]);
      expect((await queue(leo)).measured).toMatchObject([
        {
          sitterId: vera.id,
          galleryRemoved: true,
          photoRemoved: false,
          hidden: [],
          corrected: false,
        },
      ]);

      const text = await told(vera.email, /Hemos retirado 2 fotos de tu galería/);
      expect(text).toContain(why);
      expect(text).toMatch(/no oculta tu ficha/);
      expect(text).toMatch(/otra persona del equipo/);
      expect(text).not.toMatch(/Eva|example\.com/);
      expect(await told(email, /Hemos retirado fotos de la ficha/)).toContain(why);
    });

    it('tells the sitter in their account until they close the notice', async () => {
      const [leo, { vera, photos }] = [await admin('Leo'), await reportedHome()];
      const measure = async (who: Person) => (await who.call('GET', '/me')).json().measure;
      expect(await measure(vera)).toBeNull();
      await decide(leo, vera, ['gallery_removed'], { photos: [photos[0]?.id, photos[1]?.id] });
      const notice = { hidden: [], photo: false, reasons: [], gallery: [why] };
      expect(await measure(vera)).toEqual(notice);
      // Only they close their own.
      expect((await leo.call('POST', '/me/measure/seen')).statusCode).toBe(204);
      expect(await measure(vera)).toEqual(notice);
      expect((await vera.call('POST', '/me/measure/seen')).statusCode).toBe(204);
      expect(await measure(vera)).toBeNull();
      // It still counts for the team, and the file is still refused.
      expect((await file(leo, vera)).json().measure.galleryRemoved).toBe(true);
      expect((await add(vera, 'patio')).statusCode).toBe(422);

      // Another one later is told too, with its own reason.
      const reason = 'En esta se ve la cara de un menor.';
      await visit(vera, { ...eva, email: `${crypto.randomUUID()}@example.com` });
      await decide(leo, vera, ['gallery_removed', 'hidden'], { photos: [photos[2]?.id], reason });
      expect(await measure(vera)).toEqual({
        hidden: ['description'],
        photo: false,
        reasons: [reason],
        gallery: [reason],
      });
      const anyone = await app.inject({ method: 'POST', url: '/v1/me/measure/seen' });
      expect(anyone.statusCode).toBe(401);
    });

    it('does not take a removed one again, neither here nor as the photo of the profile', async () => {
      const [leo, { vera, photos }] = [await admin('Leo'), await reportedHome()];
      const patio = photos[1] as Photo;
      const downloaded = [patio.photo, patio.small].map(
        (one) => files.get(keyOf(one)) as Uint8Array,
      );
      await decide(leo, vera, ['gallery_removed'], { photos: [patio.id] });
      // The file it was made from, and the two that could be downloaded from the profile.
      for (const bytes of [picture('patio'), ...downloaded]) {
        const [here, there] = [
          await app.inject({
            method: 'POST',
            url: '/v1/me/gallery',
            headers: { cookie: vera.cookie, origin: WEB, 'content-type': 'image/webp' },
            payload: Buffer.from(bytes),
          }),
          await upload(vera, bytes),
        ];
        expect([here.statusCode, here.json().detail]).toEqual([422, 'PHOTO_REMOVED']);
        expect([there.statusCode, there.json().detail]).toEqual([422, 'PHOTO_REMOVED']);
      }
      expect((await add(vera, 'terraza')).statusCode).toBe(201);
      // It is about this sitter: the same picture may be fine in the profile of somebody else.
      const other = await sitterWith('Ana', boarding(2000));
      expect((await add(other, 'patio')).statusCode).toBe(201);
    });

    it('removes the same picture twice in a gallery without stumbling', async () => {
      const [leo, vera] = [await admin('Leo'), await sitterWith('Vera', boarding(2000))];
      await add(vera, 'patio');
      await add(vera, 'patio');
      await visit(vera, eva);
      const ids = (await gallery(vera)).map((one) => one.id);
      expect((await decide(leo, vera, ['gallery_removed'], { photos: ids })).statusCode).toBe(204);
      expect(await publicGallery(vera)).toEqual([]);
      expect(await seen(vera)).toBe(true);
    });

    it('takes the three measures at once, with a line for each and one email', async () => {
      const [leo, { vera, email, photos }] = [await admin('Leo'), await reportedHome()];
      const all = ['gallery_removed', 'photo_removed', 'hidden'];
      const chosen = { photos: [photos[0]?.id] };
      expect((await decide(leo, vera, all, chosen)).statusCode).toBe(204);
      const { decisions, measure } = (await file(leo, vera)).json();
      expect(decisions).toHaveLength(3);
      expect(measure).toEqual({
        hidden: ['description'],
        photoRemoved: true,
        galleryRemoved: true,
      });
      expect(await photoKey(vera)).toBeNull();
      const text = await told(vera.email, /Hemos ocultado tu ficha/);
      expect(text).toMatch(/ha retirado tu foto, ha retirado una foto de tu galería y ha ocultado/);
      expect(about(vera.email)).toHaveLength(1);
      expect(await told(email, /Hemos ocultado la ficha/)).toMatch(
        /retirar su foto, retirar fotos de su galería y ocultarla/,
      );
    });

    it('decides only on the gallery that was looked at', async () => {
      const [leo, { vera, photos }] = [await admin('Leo'), await reportedHome()];
      const { version } = (await file(leo, vera)).json();
      const asked = { version, photos: [photos[0]?.id] };
      await vera.call('DELETE', `/me/gallery/${photos[4]?.id}`);
      const late = await decide(leo, vera, ['gallery_removed'], asked);
      expect([late.statusCode, late.json().detail]).toEqual([409, 'PROFILE_CHANGED']);
      expect(await gallery(vera)).toHaveLength(4);
      expect((await saved(vera))[0].status).toBe('open');
    });

    it('asks which ones, and takes only photos of this gallery', async () => {
      const [leo, { vera, photos }] = [await admin('Leo'), await reportedHome()];
      const other = await sitterWith('Ana', boarding(2000));
      await add(other, 'ajena');
      const foreign = (await gallery(other))[0]?.id;
      const refused = async (outcomes: string[], more: object) => {
        const answer = await decide(leo, vera, outcomes, more);
        return [answer.statusCode, answer.json().detail];
      };
      expect(await refused(['gallery_removed'], {})).toEqual([422, 'PHOTOS_REQUIRED']);
      expect(await refused(['kept'], { photos: [photos[0]?.id] })).toEqual([
        422,
        'BAD_COMBINATION',
      ]);
      expect((await refused(['gallery_removed'], { photos: [foreign] }))[1]).toBe('NO_PHOTO');
      expect(await gallery(vera)).toHaveLength(5);
      expect(await gallery(other)).toHaveLength(1);
    });

    it('is undone by another administrator: the photos can be uploaded again', async () => {
      const [leo, mar, { vera, email, photos }] = [
        await admin('Leo'),
        await admin('Mar'),
        await reportedHome(),
      ];
      await decide(leo, vera, ['gallery_removed'], { photos: [photos[1]?.id] });
      const own = await decide(leo, vera, ['restored']);
      expect([own.statusCode, own.json().detail]).toEqual([403, 'CONFLICT_OF_INTEREST']);
      expect((await decide(mar, vera, ['restored'])).statusCode).toBe(204);
      expect((await file(mar, vera)).json().measure.galleryRemoved).toBe(false);
      expect((await queue(mar)).measured).toEqual([]);
      expect(await gallery(vera)).toHaveLength(4);
      expect((await add(vera, 'patio')).statusCode).toBe(201);
      expect(await told(vera.email, /Hemos quitado la medida/)).toMatch(
        /de tu galería no vuelven solas/,
      );
      await told(email, /Hemos quitado la medida/);
    });
  });
});
