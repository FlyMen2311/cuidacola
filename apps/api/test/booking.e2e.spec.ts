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

describe('bookings', () => {
  let database: StartedPostgreSqlContainer;
  let app: NestFastifyApplication;
  let sql: pg.Client;
  const inbox: Mail[] = [];
  let people = 0;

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

  /** A confirmed account with a profile, signed in. */
  async function person(name: string) {
    const n = ++people;
    const email = `persona${n}@example.com`;
    const auth = (path: string, payload: object) =>
      app.inject({
        method: 'POST',
        url: `/v1/auth${path}`,
        headers: { origin: WEB },
        remoteAddress: `10.1.${n}.1`,
        payload,
      });
    await auth('/sign-up/email', { email, password, name, acceptTerms: true, isAdult: true });
    await sql.query('update "user" set email_verified = true where email = $1', [email]);
    const signedIn = await auth('/sign-in/email', { email, password });
    const cookie = signedIn.cookies.map((one) => `${one.name}=${one.value}`).join('; ');
    const call = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload?: object) =>
      app.inject({
        method,
        url: `/v1/me${url}`,
        headers: { cookie, origin: WEB },
        ...(payload && { payload }),
      });
    await call('PUT', '/profile', {
      firstName: name,
      lastName: 'Secreto',
      postalCode: '46006',
      city: 'Valencia',
      phone: '600000000',
    });
    const { rows } = await sql.query('select id from "user" where email = $1', [email]);
    return { id: rows[0].id as string, email, call };
  }

  type Person = Awaited<ReturnType<typeof person>>;

  async function sitter(name: string, maxPets = 2): Promise<Person> {
    const one = await person(name);
    await one.call('PUT', '/sitter', { enabled: true });
    await sql.query('update profile set photo_key = $1 where user_id = $2', [
      `${crypto.randomUUID()}.webp`,
      one.id,
    ]);
    const saved = await one.call('PUT', '/sitter-offer', {
      description: 'Tengo un patio grande y paso las tardes en casa con ellos.',
      prices: { boarding: 1800, visits: null, walks: 950 },
      pets: ['dog'],
      dogSizes: ['medium'],
      maxPets,
      weekdays: [1, 2, 3, 4, 5, 6, 7],
    });
    expect(saved.statusCode).toBe(200);
    return one;
  }

  async function owner(name: string) {
    const one = await person(name);
    const dog = await one.call('POST', '/pets', {
      name: 'Toby',
      species: 'dog',
      size: 'medium',
      birthYear: null,
      notes: 'Teme los petardos',
    });
    return { ...one, dog: dog.json().id as string };
  }

  const from = addDays(today(), 10);
  const to = addDays(from, 3);

  const ask = (who: Person & { dog: string }, whom: Person, change: object = {}) =>
    who.call('POST', '/bookings', {
      sitterId: whom.id,
      service: 'boarding',
      from,
      to,
      petIds: [who.dog],
      message: 'Hola',
      ...change,
    });

  const answer = (who: Person, id: string, status: string) =>
    who.call('PUT', `/bookings/${id}/status`, { status });

  const mailsTo = (who: Person) => inbox.filter((mail) => mail.to === who.email);

  it('goes from request to accepted, telling each side', async () => {
    const [vera, ana] = [await sitter('Vera'), await owner('Ana')];
    const asked = await ask(ana, vera);
    expect(asked.statusCode).toBe(201);
    const { id } = asked.json();
    await vi.waitFor(() => expect(mailsTo(vera).at(-1)?.subject).toContain('solicitud'));

    const seen = (await vera.call('GET', `/bookings/${id}`)).json();
    expect(seen).toMatchObject({
      role: 'sitter',
      status: 'requested',
      choices: ['accepted', 'declined'],
      totalCents: 5400,
      other: { firstName: 'Ana', lastInitial: 'S', city: 'Valencia', photo: null },
      pets: [{ name: 'Toby', notes: 'Teme los petardos' }],
    });
    // No surname, phone, email or account id of the other person.
    expect(JSON.stringify(seen)).not.toMatch(/Secreto|600000000|@example/);
    expect(JSON.stringify(seen)).not.toContain(ana.id);

    expect((await answer(ana, id, 'accepted')).statusCode).toBe(409);
    expect((await answer(vera, id, 'accepted')).statusCode).toBe(204);
    await vi.waitFor(() => expect(mailsTo(ana).at(-1)?.subject).toContain('aceptado'));
    expect((await answer(vera, id, 'declined')).statusCode).toBe(409);

    expect((await answer(ana, id, 'cancelled')).statusCode).toBe(204);
    const list = (await vera.call('GET', '/bookings')).json().bookings;
    expect(list).toMatchObject([{ id, status: 'cancelled', choices: [] }]);
  });

  it('does not exist for anyone else', async () => {
    const [vera, ana, eva] = [await sitter('Vera'), await owner('Ana'), await owner('Eva')];
    const { id } = (await ask(ana, vera)).json();
    expect((await eva.call('GET', `/bookings/${id}`)).statusCode).toBe(404);
    expect((await answer(eva, id, 'cancelled')).statusCode).toBe(404);
    expect((await eva.call('GET', '/bookings')).json()).toEqual({ bookings: [] });
  });

  it('refuses what cannot be booked', async () => {
    const [vera, ana, eva] = [await sitter('Vera'), await owner('Ana'), await owner('Eva')];
    expect((await ask(ana, vera, { petIds: [eva.dog] })).json().detail).toBe('UNKNOWN_PET');
    expect((await ask(ana, vera, { service: 'visits' })).json().detail).toBe('SERVICE_NOT_OFFERED');
    expect((await ask(ana, vera, { from: addDays(today(), -1) })).json().detail).toBe('DATES');
    expect((await ask(ana, eva)).statusCode).toBe(404);
    expect((await ask(ana, vera, { totalCents: 1 })).statusCode).toBe(422);
  });

  it('keeps a single pending request for the same days', async () => {
    const [vera, ana] = [await sitter('Vera'), await owner('Ana')];
    const twice = await Promise.all([ask(ana, vera), ask(ana, vera)]);
    expect(twice.map((one) => one.statusCode).sort()).toEqual([201, 409]);
  });

  it('never accepts more animals than there is room for, even at once', async () => {
    const vera = await sitter('Vera', 1);
    const [ana, eva] = [await owner('Ana'), await owner('Eva')];
    const ids = [(await ask(ana, vera)).json().id, (await ask(eva, vera)).json().id];
    const answers = await Promise.all(ids.map((id) => answer(vera, id, 'accepted')));
    expect(answers.map((one) => one.statusCode).sort()).toEqual([204, 409]);
    expect(answers.find((one) => one.statusCode === 409)?.json().detail).toBe('NO_ROOM');
  });

  it('is part of the data of both, and goes with the account', async () => {
    const [vera, ana] = [await sitter('Vera'), await owner('Ana')];
    await ask(ana, vera);
    const mine = (await ana.call('GET', '/export')).json();
    expect(mine.bookings).toMatchObject([{ role: 'owner', pets: [{ name: 'Toby' }] }]);
    // The sitter's file says there was a request, not what the other person wrote about their dog.
    const theirs = (await vera.call('GET', '/export')).json();
    expect(theirs.bookings).toMatchObject([{ role: 'sitter', pets: [] }]);

    expect((await ana.call('DELETE', '')).statusCode).toBe(204);
    expect((await vera.call('GET', '/bookings')).json()).toEqual({ bookings: [] });
  });

  describe('chat', () => {
    const say = (who: Person, id: string, body: string) =>
      who.call('POST', `/bookings/${id}/messages`, { body });
    const read = async (who: Person, id: string, after = '') =>
      (await who.call('GET', `/bookings/${id}/messages${after && `?after=${after}`}`)).json();
    const unread = async (who: Person, id: string) =>
      (await who.call('GET', `/bookings/${id}`)).json().unread;
    const mails = (who: Person) =>
      mailsTo(who).filter((mail) => mail.subject.includes('mensaje')).length;

    async function conversation() {
      const [vera, ana] = [await sitter('Vera'), await owner('Ana')];
      const { id } = (await ask(ana, vera)).json();
      return { vera, ana, id };
    }

    it('passes messages in order, counting the unread and mailing only the first', async () => {
      const { vera, ana, id } = await conversation();
      expect((await say(ana, id, '  ¿Tienes jardín?  ')).statusCode).toBe(201);
      await say(ana, id, 'Toby es muy bueno');
      expect(await unread(vera, id)).toBe(2);
      expect(await unread(ana, id)).toBe(0);
      await vi.waitFor(() => expect(mails(vera)).toBe(1));
      expect(JSON.stringify(mailsTo(vera))).not.toContain('jardín');

      const { messages, open } = await read(vera, id);
      expect(open).toBe(true);
      expect(messages).toMatchObject([
        { mine: false, body: '¿Tienes jardín?' },
        { mine: false, body: 'Toby es muy bueno' },
      ]);
      const upTo = messages[0].id;
      await vera.call('PUT', `/bookings/${id}/messages/read`, { upTo });
      expect(await unread(vera, id)).toBe(1);
      await vera.call('PUT', `/bookings/${id}/messages/read`, { upTo: messages[1].id });
      expect(await unread(vera, id)).toBe(0);
      // Reading an older one again does not bring the newer back.
      await vera.call('PUT', `/bookings/${id}/messages/read`, { upTo });
      expect(await unread(vera, id)).toBe(0);

      expect((await read(vera, id, upTo)).messages).toHaveLength(1);
      await say(ana, id, 'Otra cosa');
      await vi.waitFor(() => expect(mails(vera)).toBe(2));
    });

    it('is closed to everyone else and once the booking is off', async () => {
      const { vera, ana, id } = await conversation();
      const eva = await owner('Eva');
      expect((await say(eva, id, 'hola')).statusCode).toBe(404);
      expect((await eva.call('GET', `/bookings/${id}/messages`)).statusCode).toBe(404);
      expect((await say(ana, id, '   ')).statusCode).toBe(422);
      await say(ana, id, 'Hola');
      await answer(vera, id, 'declined');
      expect((await say(ana, id, '¿Seguro?')).statusCode).toBe(409);
      expect(await read(ana, id)).toMatchObject({ open: false, messages: [{ body: 'Hola' }] });
    });

    it('slows down someone writing without stopping', async () => {
      const { ana, id } = await conversation();
      const all = await Promise.all(Array.from({ length: 23 }, () => say(ana, id, 'eh')));
      expect(all.filter((one) => one.statusCode === 201)).toHaveLength(20);
      expect(all.filter((one) => one.statusCode === 429)).toHaveLength(3);
    });

    it('is part of the data of both and goes with the account', async () => {
      const { vera, ana, id } = await conversation();
      await say(ana, id, 'Hola');
      const theirs = (await vera.call('GET', '/export')).json();
      expect(theirs.bookings[0].chat).toMatchObject([{ mine: false, body: 'Hola' }]);
      await ana.call('DELETE', '');
      const left = await sql.query('select count(*) from chat_message where booking_id = $1', [id]);
      expect(left.rows[0].count).toBe('0');
    });
  });
});
