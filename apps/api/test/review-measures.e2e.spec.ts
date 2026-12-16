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

describe('a review with a measure of the team', () => {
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

  async function person(name: string, postalCode = '46006') {
    const n = ++people;
    const email = `persona${n}@example.com`;
    const auth = (path: string, payload: object) =>
      app.inject({
        method: 'POST',
        url: `/v1/auth${path}`,
        headers: { origin: WEB },
        remoteAddress: `10.2.${n}.1`,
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
      postalCode,
      city: 'Valencia',
      phone: null,
    });
    const { rows } = await sql.query('select id from "user" where email = $1', [email]);
    return { id: rows[0].id as string, email, call };
  }

  type Person = Awaited<ReturnType<typeof person>>;

  async function sitter(name: string, postalCode = '46006'): Promise<Person> {
    const one = await person(name, postalCode);
    await one.call('PUT', '/me/sitter', { enabled: true });
    await sql.query('update profile set photo_key = $1 where user_id = $2', [
      `${crypto.randomUUID()}.webp`,
      one.id,
    ]);
    await one.call('PUT', '/me/sitter-offer', {
      description: 'Tengo un patio grande y paso las tardes en casa con ellos.',
      prices: { boarding: null, visits: null, walks: 950 },
      pets: ['dog'],
      dogSizes: ['medium'],
      maxPets: 5,
      weekdays: [1, 2, 3, 4, 5, 6, 7],
    });
    return one;
  }

  /** An accepted booking that ended `daysAgo` days ago. */
  async function booked(who: Person, whom: Person, daysAgo = 2) {
    const dog = (
      await who.call('POST', '/me/pets', {
        name: 'Toby',
        species: 'dog',
        size: 'medium',
        birthYear: null,
        notes: null,
      })
    ).json().id;
    const asked = await who.call('POST', '/me/bookings', {
      sitterId: whom.id,
      service: 'walks',
      from: addDays(today(), 3),
      to: addDays(today(), 3),
      petIds: [dog],
      message: null,
    });
    const { id } = asked.json();
    // Time travel: the dates are moved back instead of waiting.
    await sql.query(
      "update booking set status = 'accepted', from_date = $2, to_date = $2 where id = $1",
      [id, addDays(today(), -daysAgo)],
    );
    // Only a booking that was paid can be completed (spec 008b, FR-011).
    await sql.query(
      `insert into payment (booking_id, status, amount_cents, fee_cents, payout_cents, reference)
       values ($1, 'released', 1000, 150, 850, 'sim_test')`,
      [id],
    );
    return id as string;
  }

  const review = (who: Person, id: string, rating: number, comment: string | null = null) =>
    who.call('POST', `/me/bookings/${id}/review`, { rating, comment });
  const reply = (who: Person, id: string, direction: string, text: string) =>
    who.call('POST', `/me/bookings/${id}/reviews/${direction}/reply`, { body: text });

  async function reviewed() {
    const [vera, ana] = [await sitter('Vera'), await person('Ana')];
    const id = await booked(ana, vera);
    await review(ana, id, 3, 'Llegó tarde');
    await review(vera, id, 5, 'Muy buena dueña');
    return { vera, ana, id };
  }
  /** What an administrator does, until there is a way to ask for it. */
  const measure = (id: string, column: 'comment_hidden_at' | 'withdrawn_at', on = true) =>
    sql.query(
      `update review set ${column} = ${on ? 'now()' : 'null'}
       where booking_id = $1 and direction = 'owner_to_sitter'`,
      [id],
    );
  const ofBooking = async (who: Person, id: string) =>
    (await who.call('GET', `/me/bookings/${id}/review`)).json();
  const ofSitter = async (who: Person) =>
    (await app.inject({ url: `/v1/sitters/${who.id}/reviews` })).json();
  const exported = async (who: Person) => (await who.call('GET', '/me/export')).json();

  it('says which review is which, and that nothing happened to it', async () => {
    const { vera, ana, id } = await reviewed();
    const [listed] = (await ofSitter(vera)).reviews;
    expect(listed).toMatchObject({ comment: 'Llegó tarde', commentHidden: false });
    expect(listed.id).toEqual(expect.any(String));
    const untouched = { id: listed.id, commentHidden: false };
    expect((await ofBooking(vera, id)).theirs).toMatchObject(untouched);
    expect((await ofBooking(ana, id)).mine).toMatchObject({ ...untouched, withdrawn: false });
  });

  describe('when its comment is hidden', () => {
    it('keeps the stars, their weight and the answer', async () => {
      const { vera, id } = await reviewed();
      await reply(vera, id, 'owner_to_sitter', 'Hubo un atasco');
      await measure(id, 'comment_hidden_at');
      expect(await ofSitter(vera)).toMatchObject({
        rating: { average: 3, count: 1 },
        reviews: [
          { rating: 3, comment: null, commentHidden: true, reply: { body: 'Hubo un atasco' } },
        ],
      });
      expect((await ofBooking(vera, id)).theirs).toMatchObject({
        rating: 3,
        comment: null,
        commentHidden: true,
        reply: { body: 'Hubo un atasco' },
      });
    });

    it('is still read by whoever wrote it, and by nobody else anywhere', async () => {
      const { vera, ana, id } = await reviewed();
      await measure(id, 'comment_hidden_at');
      expect((await ofBooking(ana, id)).mine).toMatchObject({
        comment: 'Llegó tarde',
        commentHidden: true,
        withdrawn: false,
      });
      const hers = (await exported(ana)).reviews.find((one: { written: boolean }) => one.written);
      expect(hers).toMatchObject({ comment: 'Llegó tarde', commentHidden: true, withdrawn: false });

      const read = await Promise.all([
        app.inject({ url: `/v1/sitters/${vera.id}` }),
        app.inject({ url: `/v1/sitters/${vera.id}/reviews` }),
        app.inject({ url: '/v1/sitters?postalCode=46006' }),
        vera.call('GET', '/me/bookings'),
        vera.call('GET', `/me/bookings/${id}`),
        vera.call('GET', `/me/bookings/${id}/review`),
        vera.call('GET', '/me/export'),
      ]);
      for (const answer of read) {
        expect(answer.statusCode).toBe(200);
        expect(answer.body).not.toContain('Llegó tarde');
      }
      expect(inbox.some((mail) => JSON.stringify(mail).includes('Llegó tarde'))).toBe(false);
    });

    it('can still be answered in time', async () => {
      const { vera, id } = await reviewed();
      await measure(id, 'comment_hidden_at');
      expect((await ofBooking(vera, id)).theirs.canReply).toBe(true);
      expect((await reply(vera, id, 'owner_to_sitter', 'Lo siento')).statusCode).toBe(204);
    });
  });

  describe('when it is withdrawn', () => {
    it('goes, with its stars and its answer, from everywhere others look', async () => {
      const { vera, ana, id } = await reviewed();
      const other = await person('Otra');
      const second = await booked(other, vera);
      await review(other, second, 5, 'Encantada');
      await review(vera, second, 5);
      await reply(vera, id, 'owner_to_sitter', 'Hubo un atasco');
      const replyId = (await ofBooking(vera, id)).theirs.reply.id;
      expect((await ofSitter(vera)).rating).toEqual({ average: 4, count: 2 });

      await measure(id, 'withdrawn_at');
      const alone = { average: 5, count: 1 };
      const page = await ofSitter(vera);
      expect(page.rating).toEqual(alone);
      expect(page.reviews).toMatchObject([{ comment: 'Encantada' }]);
      expect((await app.inject({ url: `/v1/sitters/${vera.id}` })).json().rating).toEqual(alone);
      expect((await ofBooking(ana, id)).about).toEqual(alone);
      expect((await ofBooking(vera, id)).theirs).toBeNull();
      const received = (await exported(vera)).reviews.filter(
        (one: { written: boolean }) => !one.written,
      );
      expect(received).toMatchObject([{ comment: 'Encantada' }]);
      // The answer goes with it, also for whoever could report it.
      expect((await exported(ana)).replies).toEqual([]);
      const report = await ana.call('POST', `/review-replies/${replyId}/reports`, {
        reason: 'offensive',
      });
      expect(report.statusCode).toBe(404);
    });

    it('moves the sitter in the search', async () => {
      const [good, bad] = [await sitter('Buena', '46001'), await sitter('Mala', '46001')];
      const ids: string[] = [];
      for (const [who, stars] of [
        [good, 4],
        [bad, 1],
      ] as const) {
        const owner = await person('Dueña');
        const id = await booked(owner, who);
        await review(owner, id, stars);
        await review(who, id, 5);
        ids.push(id);
      }
      const order = async () =>
        (await app.inject({ url: '/v1/sitters?postalCode=46001&sort=rating' }))
          .json()
          .sitters.filter((one: { id: string }) => [good.id, bad.id].includes(one.id))
          .map((one: { firstName: string; rating: object | null }) => [one.firstName, one.rating]);
      expect((await order()).map(([name]: [string]) => name)).toEqual(['Buena', 'Mala']);
      await measure(ids[1] as string, 'withdrawn_at');
      // Without reviews it weighs as a new sitter does, which is more than a four.
      expect(await order()).toEqual([
        ['Mala', null],
        ['Buena', { average: 4, count: 1 }],
      ]);
    });

    it('is still shown to whoever wrote it, who cannot write another', async () => {
      const { vera, ana, id } = await reviewed();
      await reply(vera, id, 'owner_to_sitter', 'Hubo un atasco');
      await measure(id, 'withdrawn_at');
      const seen = await ofBooking(ana, id);
      expect(seen).toMatchObject({
        canReview: false,
        mine: { rating: 3, comment: 'Llegó tarde', withdrawn: true, reply: null },
      });
      const hers = (await exported(ana)).reviews.find((one: { written: boolean }) => one.written);
      expect(hers).toMatchObject({ comment: 'Llegó tarde', withdrawn: true });
      expect((await review(ana, id, 1, 'Otra vez')).statusCode).toBe(409);
    });

    it('does not change what the other side may see, nor promises what will not come', async () => {
      const { vera, ana, id } = await reviewed();
      await measure(id, 'withdrawn_at');
      expect((await ofBooking(ana, id)).theirs).toMatchObject({ comment: 'Muy buena dueña' });
      expect(await ofBooking(vera, id)).toMatchObject({ theirs: null, waiting: false });

      const alone = await booked(ana, vera);
      await review(ana, alone, 2);
      expect(await ofBooking(ana, alone)).toMatchObject({ theirs: null, waiting: true });
    });

    it('cannot be answered', async () => {
      const { vera, id } = await reviewed();
      await measure(id, 'withdrawn_at');
      expect((await reply(vera, id, 'owner_to_sitter', 'Es mentira')).statusCode).toBe(409);
    });

    it('comes back as it was when the measure is undone', async () => {
      const { vera, id } = await reviewed();
      await measure(id, 'withdrawn_at');
      await measure(id, 'withdrawn_at', false);
      expect(await ofSitter(vera)).toMatchObject({
        rating: { average: 3, count: 1 },
        reviews: [{ comment: 'Llegó tarde', commentHidden: false }],
      });
    });
  });
});
