import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { Bookings } from '../src/modules/bookings/application/bookings.js';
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
    await vi.waitFor(() => expect(mailsTo(vera).at(-1)?.subject).toContain('Ana te pide'));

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
    await vi.waitFor(() => expect(mailsTo(ana).at(-1)?.subject).toContain('Vera ha aceptado'));
    expect(mailsTo(ana).at(-1)?.text).toMatch(
      /paga 54,00 € antes del \d+ de [a-z]+ a las \d\d:\d\d\./,
    );
    expect(JSON.stringify(inbox)).not.toMatch(/Secreto|600000000|petardos/);
    expect((await answer(vera, id, 'declined')).statusCode).toBe(409);

    expect((await answer(ana, id, 'cancelled')).statusCode).toBe(204);
    const list = (await vera.call('GET', '/bookings')).json().bookings;
    expect(list).toMatchObject([{ id, status: 'cancelled', choices: [] }]);
  });

  it('tells the sitter by mail that it is paid, once', async () => {
    const [vera, ana] = [await sitter('Vera'), await owner('Ana')];
    const { id } = (await ask(ana, vera, { service: 'walks', to: from })).json();
    await answer(vera, id, 'accepted');
    const paid = () => mailsTo(vera).filter((mail) => mail.subject.includes('ya ha pagado'));
    expect(paid()).toEqual([]);
    expect((await ana.call('POST', `/bookings/${id}/payment`)).statusCode).toBe(200);
    await vi.waitFor(() => expect(paid()).toHaveLength(1));
    expect(paid()[0]?.text).toContain('Paseos con Ana, ');
    expect(paid()[0]?.text).toContain(`/bookings/${id}`);
    expect((await ana.call('POST', `/bookings/${id}/payment`)).statusCode).toBe(409);
    expect(paid()).toHaveLength(1);
  });

  it('writes to both the day after the care, and not to an account that is gone', async () => {
    const day = (id: string) =>
      sql.query('update booking set from_date = $2, to_date = $2 where id = $1', [
        id,
        addDays(today(), -1),
      ]);
    const asking = (who: Person) =>
      mailsTo(who).filter((mail) => mail.subject.startsWith('¿Qué tal con'));
    const paid = async () => {
      const [vera, ana] = [await sitter('Vera'), await owner('Ana')];
      const { id } = (await ask(ana, vera, { service: 'walks', to: from })).json();
      await answer(vera, id, 'accepted');
      await ana.call('POST', `/bookings/${id}/payment`);
      await day(id);
      return { vera, ana, id };
    };
    const one = await paid();
    const gone = await paid();
    await sql.query('update "user" set deleted_at = now() where id = $1', [gone.ana.id]);
    await app.get(Bookings).sweep(new Date(`${today()}T12:00:00Z`));
    await vi.waitFor(() => {
      expect(asking(one.vera)).toHaveLength(1);
      expect(asking(one.ana)).toHaveLength(1);
      expect(asking(gone.vera)).toHaveLength(1);
    });
    expect(asking(one.ana)[0]?.subject).toContain('¿Qué tal con Vera?');
    expect(asking(one.ana)[0]?.text).toMatch(
      /Puedes valorar a Vera hasta .*\n\nSi algo fue mal, pide ayuda/,
    );
    expect(asking(one.vera)[0]?.text).toContain('Puedes valorar a Ana hasta el ');
    expect(asking(gone.ana)).toEqual([]);
  });

  const publicPage = async (id: string) =>
    (await app.inject({ method: 'GET', url: `/v1/sitters/${id}` })).json();

  it('counts what a sitter cancels, refunds the owner and tells them where to look next', async () => {
    const [vera, ana] = [await sitter('Vera'), await owner('Ana')];
    const kept = (await ask(ana, vera, { service: 'walks', to: from })).json().id;
    const dropped = (await ask(ana, vera, { from: addDays(from, 5), to: addDays(from, 8) })).json()
      .id;
    await answer(vera, kept, 'accepted');
    await answer(vera, dropped, 'accepted');
    expect(await publicPage(vera.id)).toMatchObject({
      cancellations: { cancelled: 0, accepted: 2 },
    });

    expect((await answer(vera, dropped, 'cancelled')).statusCode).toBe(204);
    expect(await publicPage(vera.id)).toMatchObject({
      cancellations: { cancelled: 1, accepted: 2 },
    });
    // The owner is told, with everything coming back and a link to the same kind of search.
    await vi.waitFor(() => expect(mailsTo(ana).at(-1)?.text).toContain('Te devolvemos todo'));
    // First the booking, where the sitters free those days are listed; the plain search stays as a second way.
    expect(mailsTo(ana).at(-1)?.text).toContain('quién puede cubrir esas mismas fechas');
    expect(mailsTo(ana).at(-1)?.text).toContain(`/bookings/${dropped}`);
    expect(mailsTo(ana).at(-1)?.text).toContain('/search?service=boarding&pet=dog');
    const mine = (await ana.call('GET', `/bookings/${dropped}`)).json();
    expect(mine).toMatchObject({ status: 'cancelled', cancelledBy: 'sitter' });

    // Cancelled by the owner it is not the sitter's doing, and a pending one never counted.
    const pending = (
      await ask(ana, vera, { from: addDays(from, 20), to: addDays(from, 22) })
    ).json().id;
    await answer(ana, pending, 'cancelled');
    expect(await publicPage(vera.id)).toMatchObject({
      cancellations: { cancelled: 1, accepted: 2 },
    });
  });

  it('puts behind in the search the sitter with three cancellations in 90 days', async () => {
    const [first, second, ana] = [await sitter('Vera'), await sitter('Pau'), await owner('Ana')];
    const around = async (sort: string) =>
      (
        await app.inject({
          method: 'GET',
          url: `/v1/sitters?postalCode=46006&radiusKm=5&sort=${sort}&pet=dog`,
        })
      )
        .json()
        .sitters.map((one: { id: string }) => one.id)
        .filter((id: string) => id === first.id || id === second.id);
    // Same place and no reviews: the one saved last goes first.
    expect(await around('best')).toEqual([second.id, first.id]);

    const cancelled = async (days: number) =>
      sql.query(
        `insert into booking (id, owner_id, sitter_id, service, from_date, to_date, status, pets, unit_cents,
           total_cents, cancelled_by, cancelled_on, refund_cents)
         values ($1, $2, $3, 'walks', $4, $4, 'cancelled', '[]', 950, 950, 'sitter',
           (now() at time zone 'Europe/Madrid')::date - $5::int, 950)`,
        [crypto.randomUUID(), ana.id, second.id, addDays(today(), 30), days],
      );
    await cancelled(1);
    await cancelled(40);
    expect(await around('best')).toEqual([second.id, first.id]);
    await cancelled(89);
    expect(await around('best')).toEqual([first.id, second.id]);
    expect(await around('rating')).toEqual([first.id, second.id]);
    // Whoever asks for plain distance gets plain distance.
    expect(await around('distance')).toEqual([second.id, first.id]);

    // The window rolls: a cancellation older than 90 days stops counting.
    await sql.query(
      `update booking set cancelled_on = cancelled_on - 10 where sitter_id = $1 and cancelled_on = (now() at time zone 'Europe/Madrid')::date - 89`,
      [second.id],
    );
    expect(await around('best')).toEqual([second.id, first.id]);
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

  it('keeps at most ten requests waiting per person, even when they arrive at once', async () => {
    const [vera, ana] = [await sitter('Vera'), await owner('Ana')];
    // Walks on days three apart: none is the same request as another.
    const day = (n: number) => addDays(today(), 10 + 3 * n);
    const all = await Promise.all(
      Array.from({ length: 12 }, (_, n) =>
        ask(ana, vera, { service: 'walks', from: day(n), to: day(n) }),
      ),
    );
    expect(all.filter((one) => one.statusCode === 201)).toHaveLength(10);
    const refused = all.filter((one) => one.statusCode !== 201);
    expect(refused.map((one) => [one.statusCode, one.json().detail])).toEqual([
      [409, 'TOO_MANY_PENDING'],
      [409, 'TOO_MANY_PENDING'],
    ]);

    // Once one of them is answered, there is room again.
    const [first] = (await ana.call('GET', '/bookings')).json().bookings;
    expect((await answer(vera, first.id, 'declined')).statusCode).toBe(204);
    const again = await ask(ana, vera, { service: 'walks', from: day(20), to: day(20) });
    expect(again.statusCode).toBe(201);
  });

  it('never lets anyone book themselves', async () => {
    const vera = await sitter('Vera');
    const dog = await vera.call('POST', '/pets', {
      name: 'Luna',
      species: 'dog',
      size: 'medium',
      birthYear: null,
      notes: null,
    });
    const asked = await ask({ ...vera, dog: dog.json().id }, vera);
    expect(asked.statusCode).toBe(404);
    expect(asked.json().detail).toBe('SITTER_NOT_FOUND');
    expect((await vera.call('GET', '/bookings')).json()).toEqual({ bookings: [] });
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
    const { id } = (await ask(ana, vera)).json();
    const mine = (await ana.call('GET', '/export')).json();
    expect(mine.bookings).toMatchObject([{ role: 'owner', pets: [{ name: 'Toby' }] }]);
    // The sitter's file says there was a request, not what the other person wrote about their dog.
    const theirs = (await vera.call('GET', '/export')).json();
    expect(theirs.bookings).toMatchObject([{ role: 'sitter', pets: [] }]);

    // A request nobody has answered is somebody else's wait: it has to be settled before leaving.
    const refused = await ana.call('DELETE', '');
    expect(refused.statusCode).toBe(409);
    expect(refused.json().detail).toBe('OPEN_BOOKING');
    expect((await answer(vera, id, 'declined')).statusCode).toBe(204);
    expect((await ana.call('DELETE', '')).statusCode).toBe(204);
    // No money moved, so there is nothing to keep: the booking goes too.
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
      await answer(vera, id, 'declined');
      expect((await ana.call('DELETE', '')).statusCode).toBe(204);
      const left = await sql.query('select count(*) from chat_message where booking_id = $1', [id]);
      expect(left.rows[0].count).toBe('0');
    });
  });
});
