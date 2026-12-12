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
import { Payments } from '../src/modules/payments/application/payments.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('disputes', () => {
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
    const email = `persona${n}@example.com`;
    const auth = (path: string, payload: object) =>
      app.inject({
        method: 'POST',
        url: `/v1/auth${path}`,
        headers: { origin: WEB },
        remoteAddress: `10.6.${n}.1`,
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
    return { id: rows[0].id as string, email, call };
  }

  type Person = Awaited<ReturnType<typeof person>>;

  async function booked(): Promise<{ owner: Person; sitter: Person; id: string }> {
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
    const asked = await owner.call('POST', '/me/bookings', {
      sitterId: sitter.id,
      service: 'walks',
      from: addDays(today(), 3),
      to: addDays(today(), 3),
      petIds: [dog],
      message: null,
    });
    return { owner, sitter, id: asked.json().id };
  }

  const pay = (who: Person, id: string) => who.call('POST', `/me/bookings/${id}/payment`);
  const state = async (who: Person, id: string) =>
    (await who.call('GET', `/me/bookings/${id}/payment`)).json();
  const accept = (sitter: Person, id: string) =>
    sitter.call('PUT', `/me/bookings/${id}/status`, { status: 'accepted' });
  const moveTo = (id: string, daysFromToday: number) =>
    sql.query('update booking set from_date = $2, to_date = $2 where id = $1', [
      id,
      addDays(today(), daysFromToday),
    ]);
  const open = (
    who: Person,
    id: string,
    body: object = { reason: 'no_show', description: 'No vino a recoger al perro a la hora.' },
  ) => who.call('POST', `/me/bookings/${id}/dispute`, body);
  const respond = (who: Person, id: string, description = 'Yo estuve allí a la hora acordada.') =>
    who.call('PUT', `/me/bookings/${id}/dispute/response`, { description });
  const seen = async (who: Person, id: string) =>
    (await who.call('GET', `/me/bookings/${id}/dispute`)).json();
  const mailsTo = (who: Person) => inbox.filter((mail) => mail.to === who.email);

  /** Paid, and the care ended `daysAgo` days ago. */
  async function paidAndOver(daysAgo: number) {
    const found = await booked();
    await accept(found.sitter, found.id);
    await pay(found.owner, found.id);
    await moveTo(found.id, -daysAgo);
    return found;
  }

  it('cannot be opened before the care is over, without money held, or once it has been handed over', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    // Nothing paid yet.
    await moveTo(id, -1);
    expect((await open(owner, id)).statusCode).toBe(409);
    expect((await seen(owner, id)).canOpen).toBe(false);

    const early = await booked();
    await accept(early.sitter, early.id);
    await pay(early.owner, early.id);
    await moveTo(early.id, 0);
    expect((await open(early.owner, early.id)).statusCode).toBe(409);

    // Three days on, the money has gone to the sitter and there is nothing left to decide.
    const late = await paidAndOver(3);
    expect(await state(late.owner, late.id)).toMatchObject({ status: 'released' });
    expect((await open(late.owner, late.id)).statusCode).toBe(409);
  });

  it('opens within the two days, holds the money back and tells the other side', async () => {
    const { owner, sitter, id } = await paidAndOver(1);
    expect(await seen(owner, id)).toMatchObject({
      canOpen: true,
      canRespond: false,
      dispute: null,
    });
    expect((await open(owner, id)).statusCode).toBe(204);

    const mine = await seen(owner, id);
    expect(mine).toMatchObject({
      canOpen: false,
      canRespond: false,
      dispute: { byMe: true, reason: 'no_show', status: 'open', response: null },
    });
    const theirs = await seen(sitter, id);
    expect(theirs).toMatchObject({
      canRespond: true,
      dispute: { byMe: false, description: 'No vino a recoger al perro a la hora.' },
    });
    // They have 48 hours.
    const left = Date.parse(theirs.dispute.respondBy) - Date.now();
    expect(left).toBeGreaterThan(47 * 3_600_000);
    expect(left).toBeLessThanOrEqual(48 * 3_600_000);

    await vi.waitFor(() => expect(mailsTo(sitter).at(-1)?.subject).toContain('disputa'));
    expect(mailsTo(sitter).at(-1)?.text).toContain('Puedes dar tu versión hasta');

    // The money stays where it is, even after the time to complain would have passed.
    expect(await state(owner, id)).toMatchObject({ status: 'held', frozen: true });
    await moveTo(id, -10);
    expect(await app.get(Payments).settle(id)).toBe(0);
    expect(await state(sitter, id)).toMatchObject({ status: 'held', frozen: true });
  });

  it('is one per booking, and for those who took part', async () => {
    const { owner, sitter, id } = await paidAndOver(1);
    const stranger = await person('Eva');
    expect((await open(stranger, id)).statusCode).toBe(404);
    expect((await stranger.call('GET', `/me/bookings/${id}/dispute`)).statusCode).toBe(404);
    expect((await open(owner, id)).statusCode).toBe(204);
    expect((await open(owner, id)).statusCode).toBe(409);
    // The other side cannot open a second one either: it would be the same booking.
    const second = await open(sitter, id);
    expect(second.statusCode).toBe(409);
    expect(second.json().detail).toBe('ALREADY_OPEN');
    const racing = await paidAndOver(1);
    const all = await Promise.all([
      open(racing.owner, racing.id),
      open(racing.sitter, racing.id),
      open(racing.owner, racing.id),
    ]);
    expect(all.map((one) => one.statusCode).sort()).toEqual([204, 409, 409]);
  });

  it('lets the other side give their version once, in time, and both see both', async () => {
    const { owner, sitter, id } = await paidAndOver(1);
    await open(owner, id);
    // The one who opened it has said what they had to say.
    expect((await respond(owner, id)).statusCode).toBe(409);
    expect((await respond(sitter, id, 'corto')).statusCode).toBe(422);
    expect((await respond(sitter, id)).statusCode).toBe(204);
    expect((await respond(sitter, id)).statusCode).toBe(409);

    for (const who of [owner, sitter]) {
      expect(await seen(who, id)).toMatchObject({
        canRespond: false,
        dispute: {
          description: 'No vino a recoger al perro a la hora.',
          response: 'Yo estuve allí a la hora acordada.',
        },
      });
    }
    await vi.waitFor(() => expect(mailsTo(owner).at(-1)?.subject).toContain('versión'));
  });

  it('closes the time to answer after 48 hours', async () => {
    const { owner, sitter, id } = await paidAndOver(1);
    await open(owner, id);
    await sql.query(
      `update dispute set respond_by = now() - interval '1 minute' where booking_id = $1`,
      [id],
    );
    expect((await seen(sitter, id)).canRespond).toBe(false);
    expect((await respond(sitter, id)).statusCode).toBe(409);
    // It is decided with what there is: the money is still held for that.
    expect(await state(owner, id)).toMatchObject({ status: 'held', frozen: true });
  });

  it('refuses a reason that does not exist or a text that says nothing', async () => {
    const { owner, id } = await paidAndOver(1);
    expect(
      (await open(owner, id, { reason: 'because', description: 'Un texto largo y suficiente.' }))
        .statusCode,
    ).toBe(422);
    expect((await open(owner, id, { reason: 'no_show', description: 'corto' })).statusCode).toBe(
      422,
    );
    expect(
      (await open(owner, id, { reason: 'no_show', description: 'x'.repeat(2001) })).statusCode,
    ).toBe(422);
    expect(
      (
        await open(owner, id, {
          reason: 'no_show',
          description: 'Un texto largo y suficiente.',
          extra: 1,
        })
      ).statusCode,
    ).toBe(422);
    expect((await seen(owner, id)).dispute).toBeNull();
  });
});
