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

describe('answering a review', () => {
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

  it('lets each side answer what was written about them, once', async () => {
    const { vera, ana, id } = await reviewed();
    expect((await reply(vera, id, 'owner_to_sitter', 'Hubo un atasco, lo siento')).statusCode).toBe(
      204,
    );
    expect((await reply(ana, id, 'sitter_to_owner', 'Gracias')).statusCode).toBe(204);
    const second = await reply(vera, id, 'owner_to_sitter', 'Otra vez');
    expect(second.statusCode).toBe(409);
    expect(second.json().detail).toBe('ALREADY_REPLIED');
  });

  it('tells the author of the review that it was answered, without the text', async () => {
    const { vera, ana, id } = await reviewed();
    const notices = (to: Person) =>
      inbox.filter((one) => one.to === to.email && one.subject.includes('respondido'));
    // Writing a review is not answering one (and must not give away a review that is still blind).
    expect(notices(ana)).toEqual([]);
    expect(notices(vera)).toEqual([]);
    await reply(vera, id, 'owner_to_sitter', 'Respuesta privada de prueba');
    await vi.waitFor(() => expect(notices(ana)).toHaveLength(1));
    expect(notices(ana)[0]?.text).toContain(`/bookings/${id}`);
    expect(notices(ana)[0]?.text).not.toContain('Respuesta privada');
    expect(notices(vera)).toEqual([]);
  });

  it('is only for the person the review is about', async () => {
    const { vera, ana, id } = await reviewed();
    expect((await reply(ana, id, 'owner_to_sitter', 'Me contesto a mí')).statusCode).toBe(403);
    expect((await reply(vera, id, 'sitter_to_owner', 'No es sobre mí')).statusCode).toBe(403);
    const stranger = await person('Pepe');
    expect((await reply(stranger, id, 'owner_to_sitter', 'Hola')).statusCode).toBe(404);
  });

  it('waits until the review can be read, so nobody answers what is hidden', async () => {
    const [vera, ana] = [await sitter('Vera'), await person('Ana')];
    const id = await booked(ana, vera);
    await review(ana, id, 3);
    const early = await reply(vera, id, 'owner_to_sitter', 'Aún no');
    expect(early.statusCode).toBe(409);
    expect(early.json().detail).toBe('NOT_VISIBLE');
    const missing = await reply(ana, id, 'sitter_to_owner', 'No hay reseña');
    expect(missing.statusCode).toBe(409);
    expect(missing.json().detail).toBe('NO_REVIEW');
  });

  it('stops 14 days after the review could be read', async () => {
    const { vera, id } = await reviewed();
    await sql.query(
      "update review set created_at = now() - interval '20 days' where booking_id = $1",
      [id],
    );
    const late = await reply(vera, id, 'owner_to_sitter', 'Tarde');
    expect(late.statusCode).toBe(409);
    expect(late.json().detail).toBe('TOO_LATE');
  });

  it('takes a text of up to 1000 characters', async () => {
    const { vera, id } = await reviewed();
    expect((await reply(vera, id, 'owner_to_sitter', '   ')).statusCode).toBe(422);
    expect((await reply(vera, id, 'owner_to_sitter', 'x'.repeat(1001))).statusCode).toBe(422);
    expect((await reply(vera, id, 'nobody_to_nobody', 'Hola')).statusCode).toBe(422);
    expect((await reply(vera, id, 'owner_to_sitter', 'x'.repeat(1000))).statusCode).toBe(204);
  });
  const publicReviews = async (whom: Person) =>
    (await app.inject({ url: `/v1/sitters/${whom.id}/reviews` })).json();
  const state = async (who: Person, id: string) =>
    (await who.call('GET', `/me/bookings/${id}/review`)).json();

  it('shows the answer under the review, in the sitter page and in the booking', async () => {
    const { vera, ana, id } = await reviewed();
    expect((await publicReviews(vera)).reviews[0].reply).toBeNull();
    expect((await state(vera, id)).theirs).toMatchObject({ canReply: true, reply: null });
    await reply(vera, id, 'owner_to_sitter', '  Hubo un atasco  ');
    expect((await publicReviews(vera)).reviews[0].reply).toMatchObject({ body: 'Hubo un atasco' });
    // The sitter sees what they answered and cannot answer again; the author sees the answer to theirs.
    expect((await state(vera, id)).theirs).toMatchObject({
      canReply: false,
      reply: { body: 'Hubo un atasco' },
    });
    expect((await state(ana, id)).mine).toMatchObject({ reply: { body: 'Hubo un atasco' } });
    // Nothing for the other side, who has not been answered.
    expect((await state(ana, id)).theirs).toMatchObject({ canReply: true, reply: null });
  });

  it('shows no answer that the team hid', async () => {
    const { vera, id } = await reviewed();
    await reply(vera, id, 'owner_to_sitter', 'Fuera de lugar');
    await sql.query('update review_reply set hidden_at = now()');
    expect((await publicReviews(vera)).reviews[0].reply).toBeNull();
    expect((await state(vera, id)).theirs).toMatchObject({ canReply: false, reply: null });
  });

  it('lets an administrator hide an answer for good, and only that', async () => {
    const { vera, ana, id } = await reviewed();
    await reply(vera, id, 'owner_to_sitter', 'Fuera de lugar');
    const hide = (who: Person) =>
      who.call('PUT', `/admin/bookings/${id}/reviews/owner_to_sitter/reply/hidden`);
    expect((await hide(ana)).statusCode).toBe(404);
    expect((await publicReviews(vera)).reviews[0].reply).not.toBeNull();
    const eva = await person('Eva');
    await sql.query('insert into admin (user_id) values ($1)', [eva.id]);
    expect((await hide(eva)).statusCode).toBe(204);
    const review = (await publicReviews(vera)).reviews[0];
    expect(review.reply).toBeNull();
    expect(review.rating).toBe(3);
    expect((await hide(eva)).statusCode).toBe(404);
  });

  it('goes into the data export of both, and goes away with the account that wrote it', async () => {
    const { vera, ana, id } = await reviewed();
    await reply(vera, id, 'owner_to_sitter', 'Para mi archivo');
    const exported = async (who: Person) => (await who.call('GET', '/me/export')).json().replies;
    expect(await exported(vera)).toMatchObject([{ body: 'Para mi archivo', written: true }]);
    expect(await exported(ana)).toMatchObject([{ body: 'Para mi archivo', written: false }]);
    // Hidden by the team: it stays out of the export of the author of the review.
    await sql.query('update review_reply set hidden_at = now()');
    expect(await exported(ana)).toEqual([]);
    expect(await exported(vera)).toHaveLength(1);
    expect((await vera.call('DELETE', '/me')).statusCode).toBe(204);
    const left = await sql.query(
      'select count(*)::int as n from review_reply where review_id in (select id from review where booking_id = $1)',
      [id],
    );
    expect(left.rows[0].n).toBe(0);
  });
});
