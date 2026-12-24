import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { addDays, today } from '../src/modules/bookings/domain/dates.js';
import { type Mail, Mailer } from '../src/modules/identity/application/mailer.port.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('moderation', () => {
  let database: StartedPostgreSqlContainer;
  let app: NestFastifyApplication;
  let sql: pg.Client;
  let people = 0;
  const inbox: Mail[] = [];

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

  async function person(name: string) {
    const n = ++people;
    const email = `modera${n}@example.com`;
    const auth = (path: string, payload: object) =>
      app.inject({
        method: 'POST',
        url: `/v1/auth${path}`,
        headers: { origin: WEB },
        remoteAddress: `10.9.${n}.1`,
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
    await call('PUT', '/me/profile', {
      firstName: name,
      lastName: 'Secreto',
      postalCode: '46006',
      city: 'Valencia',
      phone: null,
    });
    const { rows } = await sql.query('select id from "user" where email = $1', [email]);
    const signIn = () => auth('/sign-in/email', { email, password });
    return { id: rows[0].id as string, email, call, signIn };
  }

  async function sitterAndOwner() {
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
    ).json().id as string;
    const ask = () =>
      owner.call('POST', '/me/bookings', {
        sitterId: sitter.id,
        service: 'walks',
        from: addDays(today(), 3),
        to: addDays(today(), 3),
        petIds: [dog],
        message: null,
      });
    const first = (await ask()).json().id as string;
    return { sitter, owner, ask, first, dog };
  }

  type Person = Awaited<ReturnType<typeof person>>;

  async function administrator() {
    const admin = await person('Admin');
    await sql.query('insert into admin (user_id) values ($1)', [admin.id]);
    return admin;
  }

  const report = (who: Person, booking: string) =>
    who.call('POST', `/me/bookings/${booking}/report`, {
      reason: 'harassment',
      details: 'Me escribió mensajes amenazantes.',
    });
  const queue = async (admin: Person) => (await admin.call('GET', '/admin/reports')).json().reports;
  const reason = 'Hemos leído el chat y hay amenazas claras hacia la otra persona.';

  it('is only for administrators', async () => {
    const { owner, sitter, first } = await sitterAndOwner();
    await report(owner, first);
    expect((await owner.call('GET', '/admin/reports')).statusCode).toBe(404);
    const admin = await administrator();
    const reports = await queue(admin);
    expect(reports).toHaveLength(1);
    expect(reports[0]).toMatchObject({
      reason: 'harassment',
      subjectName: 'Vera',
      priority: false,
    });
    // The file shows who said what, by role, and never the account id nor the email of anyone.
    const file = (await admin.call('GET', `/admin/reports/${reports[0].id}`)).json();
    expect(file.report).toMatchObject({ from: 'owner', about: 'sitter' });
    expect(JSON.stringify(file)).not.toMatch(new RegExp(`${sitter.id}|${sitter.email}`));
  });

  it('puts someone several people have reported first', async () => {
    const sitter = await person('Vera');
    await sitter.call('PUT', '/me/sitter', { enabled: true });
    // Three bookings from three different owners, and one more report about somebody else.
    const bookings: { owner: Person; id: string }[] = [];
    for (const name of ['Uno', 'Dos', 'Tres']) {
      const owner = await person(name);
      const id = crypto.randomUUID();
      await sql.query(
        `insert into booking (id, owner_id, sitter_id, service, from_date, to_date, status, pets, unit_cents, total_cents)
         values ($1, $2, $3, 'walks', $4, $4, 'accepted', '[]', 950, 950)`,
        [id, owner.id, sitter.id, addDays(today(), 5)],
      );
      bookings.push({ owner, id });
    }
    const other = await sitterAndOwner();
    await report(other.owner, other.first);
    const admin = await administrator();
    const before = await queue(admin);
    for (const { owner, id } of bookings) await report(owner, id);
    const after = await queue(admin);
    expect(after.filter((one: { priority: boolean }) => one.priority)).toHaveLength(3);
    // The three come before the one that is older.
    expect(after.slice(0, 3).every((one: { priority: boolean }) => one.priority)).toBe(true);
    expect(after.length).toBe(before.length + 3);
  });

  it('wants a reason, and a sensible end date', async () => {
    const { owner, first } = await sitterAndOwner();
    await report(owner, first);
    const admin = await administrator();
    const id = (await queue(admin)).at(-1).id;
    const decide = (body: object) => admin.call('PUT', `/admin/reports/${id}/decision`, body);
    expect((await decide({ outcome: 'warning', reason: 'no' })).statusCode).toBe(422);
    expect(
      (await decide({ outcome: 'warning', reason, until: '2030-01-01T00:00:00Z' })).statusCode,
    ).toBe(422);
    expect(
      (await decide({ outcome: 'suspension', reason, until: '2020-01-01T00:00:00Z' })).statusCode,
    ).toBe(422);
    expect((await queue(admin)).some((one: { id: string }) => one.id === id)).toBe(true);
  });

  it('warns without suspending, tells the person why, and keeps the record for good', async () => {
    const { owner, sitter, first } = await sitterAndOwner();
    await report(owner, first);
    const admin = await administrator();
    const id = (await queue(admin)).at(-1).id;
    expect(
      (await admin.call('PUT', `/admin/reports/${id}/decision`, { outcome: 'warning', reason }))
        .statusCode,
    ).toBe(204);

    const mail = inbox.findLast((one) => one.to === sitter.email);
    expect(mail?.text).toContain(reason);
    // Never who reported.
    expect(mail?.text).not.toMatch(/Ana|Secreto/);
    expect((await sitter.signIn()).statusCode).toBe(200);

    // Decided once.
    expect(
      (await admin.call('PUT', `/admin/reports/${id}/decision`, { outcome: 'no_action', reason }))
        .statusCode,
    ).toBe(409);
    expect((await queue(admin)).some((one: { id: string }) => one.id === id)).toBe(false);
    await expect(sql.query('update report_decision set reason = $1', ['otra'])).rejects.toThrow(
      /append-only/,
    );
    await expect(sql.query('delete from report_decision')).rejects.toThrow(/append-only/);
  });

  it('suspends: out at once, not offered, bookings cancelled with a full refund, and back when lifted', async () => {
    const { owner, sitter, first, ask } = await sitterAndOwner();
    await sitter.call('PUT', `/me/bookings/${first}/status`, { status: 'accepted' });
    await owner.call('POST', `/me/bookings/${first}/payment`);
    await report(owner, first);
    expect((await app.inject({ method: 'GET', url: `/v1/sitters/${sitter.id}` })).statusCode).toBe(
      200,
    );

    const admin = await administrator();
    const id = (await queue(admin)).at(-1).id;
    const until = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    expect(
      (
        await admin.call('PUT', `/admin/reports/${id}/decision`, {
          outcome: 'suspension',
          reason,
          until,
        })
      ).statusCode,
    ).toBe(204);

    // Out now, with the session they had.
    expect((await sitter.call('GET', '/me')).statusCode).toBe(401);
    const refused = await sitter.signIn();
    expect(refused.statusCode).toBe(403);
    expect(refused.json().code).toBe('ACCOUNT_SUSPENDED');
    expect(inbox.findLast((one) => one.to === sitter.email)?.text).toContain(reason);

    // Not offered any more.
    expect((await app.inject({ method: 'GET', url: `/v1/sitters/${sitter.id}` })).statusCode).toBe(
      404,
    );
    const search = await app.inject({
      method: 'GET',
      url: '/v1/sitters?postalCode=46006&radiusKm=50',
    });
    expect(search.json().sitters.map((one: { id: string }) => one.id)).not.toContain(sitter.id);
    expect((await ask()).statusCode).toBe(404);

    // What they had coming is cancelled, and the owner has everything back.
    const { rows } = await sql.query(
      'select status, cancelled_by, refund_cents, total_cents from booking where id = $1',
      [first],
    );
    expect(rows[0]).toMatchObject({ status: 'cancelled', cancelled_by: 'sitter' });
    expect(rows[0].refund_cents).toBe(rows[0].total_cents);
    const money = (await owner.call('GET', `/me/bookings/${first}/payment`)).json();
    expect(money).toMatchObject({ status: 'refunded', amountCents: 950, refundCents: 950 });

    // Lifting it lets them in again.
    const file = (await admin.call('GET', `/admin/reports/${id}`)).json();
    expect(file.suspension).not.toBeNull();
    expect(
      (await admin.call('PUT', `/admin/suspensions/${file.suspension.id}/lift`, { reason }))
        .statusCode,
    ).toBe(204);
    expect((await sitter.signIn()).statusCode).toBe(200);
    expect((await app.inject({ method: 'GET', url: `/v1/sitters/${sitter.id}` })).statusCode).toBe(
      200,
    );
  });

  it('lets a suspended person ask for a review, which another administrator decides for good', async () => {
    const { owner, sitter, first } = await sitterAndOwner();
    await report(owner, first);
    const admin = await administrator();
    const id = (await queue(admin)).at(-1).id;
    await admin.call('PUT', `/admin/reports/${id}/decision`, { outcome: 'suspension', reason });

    // The only way in is the link of the email, which says why and nothing about who reported.
    const mail = inbox.findLast((one) => one.to === sitter.email);
    const token = mail?.text.match(/appeal\?token=([^\s]+)/)?.[1] ?? '';
    expect(token).not.toBe('');
    expect(mail?.text).toContain('7 días');
    const view = await app.inject({ method: 'GET', url: `/v1/appeals/${token}` });
    expect(view.json()).toMatchObject({ reason, closed: false, statement: null });
    expect((await app.inject({ method: 'GET', url: `/v1/appeals/${token}x` })).statusCode).toBe(
      404,
    );
    expect((await app.inject({ method: 'GET', url: '/v1/appeals/nada' })).statusCode).toBe(404);

    const ask = (statement: string) =>
      app.inject({
        method: 'POST',
        url: `/v1/appeals/${token}`,
        headers: { origin: WEB },
        payload: { statement },
      });
    expect((await ask('no')).statusCode).toBe(422);
    expect(
      (await ask('Fue un malentendido y tengo los mensajes que lo demuestran.')).statusCode,
    ).toBe(204);
    // Once.
    expect((await ask('Otra vez, con otras palabras que no cambian nada.')).statusCode).toBe(409);

    // Another administrator decides; the one who suspended cannot.
    const appeals = (await admin.call('GET', '/admin/appeals')).json().appeals;
    expect(appeals).toHaveLength(1);
    const file = (await admin.call('GET', `/admin/appeals/${appeals[0].id}`)).json();
    expect(file).toMatchObject({ mine: true, suspensionReason: reason });
    const decide = (who: Person, body: object) =>
      who.call('PUT', `/admin/appeals/${appeals[0].id}/decision`, body);
    const answer = {
      outcome: 'lifted',
      reason: 'Hemos visto los mensajes completos y fue un malentendido.',
    };
    const same = await decide(admin, answer);
    expect(same.statusCode).toBe(409);
    expect(same.json().detail).toBe('CONFLICT_OF_INTEREST');
    const other = await administrator();
    expect((await decide(other, { outcome: 'lifted', reason: 'no' })).statusCode).toBe(422);
    expect((await sitter.signIn()).statusCode).toBe(403);
    expect((await decide(other, answer)).statusCode).toBe(204);

    // Final: they are back, told why, and it cannot be decided again nor changed.
    expect((await sitter.signIn()).statusCode).toBe(200);
    expect(inbox.findLast((one) => one.to === sitter.email)?.text).toContain('levantado');
    expect((await decide(other, answer)).statusCode).toBe(409);
    expect((await admin.call('GET', '/admin/appeals')).json().appeals).toHaveLength(0);
    await expect(sql.query('update appeal_decision set reason = $1', ['otra'])).rejects.toThrow(
      /append-only/,
    );
    const closed = await app.inject({ method: 'GET', url: `/v1/appeals/${token}` });
    expect(closed.json().closed).toBe(true);
  });

  it('closes the pending review when somebody lifts the suspension', async () => {
    const { owner, sitter, first } = await sitterAndOwner();
    await report(owner, first);
    const admin = await administrator();
    const id = (await queue(admin)).at(-1).id;
    await admin.call('PUT', `/admin/reports/${id}/decision`, { outcome: 'suspension', reason });
    const mails = () => inbox.filter((one) => one.to === sitter.email);
    const token = mails()
      .at(-1)
      ?.text.match(/appeal\?token=([^\s]+)/)?.[1];
    await app.inject({
      method: 'POST',
      url: `/v1/appeals/${token}`,
      headers: { origin: WEB },
      payload: { statement: 'Fue un malentendido y tengo los mensajes que lo demuestran.' },
    });
    const other = await administrator();
    const [asked] = (await other.call('GET', '/admin/appeals')).json().appeals;

    const { suspension } = (await admin.call('GET', `/admin/reports/${id}`)).json();
    const before = mails().length;
    const lift = () => admin.call('PUT', `/admin/suspensions/${suspension.id}/lift`, { reason });
    expect((await lift()).statusCode).toBe(204);

    expect((await other.call('GET', '/admin/appeals')).json().appeals).toEqual([]);
    const file = (await other.call('GET', `/admin/appeals/${asked.id}`)).json();
    expect(file).toMatchObject({ status: 'closed', decision: null });
    // Nobody can keep a suspension that is over.
    const late = await other.call('PUT', `/admin/appeals/${asked.id}/decision`, {
      outcome: 'upheld',
      reason: 'Hemos visto los mensajes completos y se mantiene.',
    });
    expect(late.statusCode).toBe(409);
    expect(late.json().detail).toBe('ALREADY_DECIDED');
    const view = (await app.inject({ method: 'GET', url: `/v1/appeals/${token}` })).json();
    expect(view.closed).toBe(true);

    // Told once, and that the review they had asked for is over.
    await vi.waitFor(() => expect(mails()).toHaveLength(before + 1));
    expect(mails().at(-1)?.subject).toContain('levantado');
    expect(mails().at(-1)?.text).toContain('se cierra la revisión que habías pedido');
    expect((await lift()).statusCode).toBe(404);
    expect(mails()).toHaveLength(before + 1);
  });

  it('tells whoever had not asked for a review that they can sign in again (spec 048)', async () => {
    const admin = await administrator();
    const other = await administrator();
    const suspended = async () => {
      const { owner, sitter, first } = await sitterAndOwner();
      await report(owner, first);
      const id = (await queue(admin)).at(-1).id;
      await admin.call('PUT', `/admin/reports/${id}/decision`, { outcome: 'suspension', reason });
      const { suspension } = (await admin.call('GET', `/admin/reports/${id}`)).json();
      const mails = () =>
        inbox.filter((one) => one.to === sitter.email && one.subject.includes('levantado'));
      return { sitter, mails, path: `/admin/suspensions/${suspension.id}/lift` };
    };
    const why = 'Nota interna: ha aclarado lo que pasó.';

    const gone = await suspended();
    await sql.query('update "user" set deleted_at = now() where email = $1', [gone.sitter.email]);
    expect((await admin.call('PUT', gone.path, { reason: why })).statusCode).toBe(204);

    // Two administrators at once: one mail.
    const here = await suspended();
    await Promise.all([admin, other].map((one) => one.call('PUT', here.path, { reason: why })));
    await vi.waitFor(() => expect(here.mails()).toHaveLength(1));
    const text = here.mails()[0]?.text ?? '';
    expect(text).toContain('ya puedes entrar');
    expect(text).toMatch(/https?:\/\/\S+\/sign-in$/);
    expect(text).not.toContain('revisión');
    expect(text).not.toContain('Nota interna');
    expect(text).not.toContain(here.sitter.email);
    expect(gone.mails()).toEqual([]);
  });

  it('writes down who lifts a suspension and why, once and for good', async () => {
    const { owner, first } = await sitterAndOwner();
    await report(owner, first);
    const admin = await administrator();
    const other = await administrator();
    const id = (await queue(admin)).at(-1).id;
    await admin.call('PUT', `/admin/reports/${id}/decision`, { outcome: 'suspension', reason });
    const { suspension } = (await admin.call('GET', `/admin/reports/${id}`)).json();
    const path = `/admin/suspensions/${suspension.id}/lift`;
    const kept = async () =>
      (await sql.query('select * from suspension_lift where suspension_id = $1', [suspension.id]))
        .rows;

    // Without a reason it is not lifted, and nothing is written.
    expect((await admin.call('PUT', path)).statusCode).toBe(422);
    const short = await admin.call('PUT', path, { reason: '  no  ' });
    expect(short.statusCode).toBe(422);
    expect(short.json().detail).toBe('REASON_TOO_SHORT');
    expect(await kept()).toEqual([]);
    const still = (await admin.call('GET', `/admin/reports/${id}`)).json();
    expect(still.suspension.id).toBe(suspension.id);

    // Two at once: only the first counts.
    const why = 'Ha aclarado lo que pasó y no hay más quejas.';
    const both = await Promise.all([
      admin.call('PUT', path, { reason: ` ${why} ` }),
      other.call('PUT', path, { reason: why }),
    ]);
    expect(both.map((one) => one.statusCode).sort()).toEqual([204, 404]);
    const rows = await kept();
    expect(rows).toHaveLength(1);
    const {
      rows: [lifted],
    } = await sql.query('select lifted_at from suspension where id = $1', [suspension.id]);
    expect(rows[0]).toMatchObject({ reason: why, lifted_at: lifted.lifted_at });
    const { rows: admins } = await sql.query('select id from "user" where id = $1', [
      rows[0].lifted_by,
    ]);
    expect(admins).toHaveLength(1);

    for (const change of [
      "update suspension_lift set reason = 'otra'",
      'delete from suspension_lift',
      'truncate suspension_lift',
    ]) {
      await expect(sql.query(change)).rejects.toThrow(/append-only/);
    }
    // It outlives what it is about.
    await sql.query('delete from suspension where id = $1', [suspension.id]);
    expect(await kept()).toHaveLength(1);
  });
});
