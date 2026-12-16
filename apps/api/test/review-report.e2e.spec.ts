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
import { ReplyReports } from '../src/modules/reviews/application/reply-reports.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('reporting a review', () => {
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
    vi.stubEnv('API_RATE_LIMIT', 'true');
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
        remoteAddress: `10.2.${n}.1`,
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
  const ofBooking = async (who: Person, id: string) =>
    (await who.call('GET', `/me/bookings/${id}/review`)).json();
  const ofSitter = async (who: Person) =>
    (await app.inject({ url: `/v1/sitters/${who.id}/reviews` })).json();
  const report = (who: Person, reviewId: string, reason = 'offensive', details?: string) =>
    who.call('POST', `/reviews/${reviewId}/reports`, { reason, details });
  let visitors = 0;
  const visit = (reviewId: string, payload: object, remoteAddress = `10.9.${++visitors}.1`) =>
    app.inject({
      method: 'POST',
      url: `/v1/reviews/${reviewId}/reports`,
      headers: { origin: WEB },
      remoteAddress,
      payload,
    });
  const eva = { name: 'Eva', email: 'Eva@Example.com', reason: 'personal_data' };
  const saved = async (reviewId: string) =>
    (await sql.query('select * from text_report where review_id = $1', [reviewId])).rows;
  const mailTo = (email: string) => inbox.filter((one) => one.to === email);

  /** What the owner wrote about the sitter, as the public page gives it. */
  async function published() {
    const all = await reviewed();
    return { ...all, reviewId: (await ofSitter(all.vera)).reviews[0].id as string };
  }

  it('takes a report from anyone who reads it, once, and nothing happens to the review', async () => {
    const { vera, reviewId } = await published();
    const reader = await person('Pepe');
    expect((await report(reader, reviewId)).statusCode).toBe(204);
    const again = await report(reader, reviewId, 'spam');
    expect(again.statusCode).toBe(409);
    expect(again.json().detail).toBe('ALREADY_REPORTED');
    expect(await saved(reviewId)).toMatchObject([
      { reporter_id: reader.id, reply_id: null, reason: 'offensive', status: 'open', email: null },
    ]);
    expect(await ofSitter(vera)).toMatchObject({
      rating: { average: 3, count: 1 },
      reviews: [{ comment: 'Llegó tarde' }],
    });
  });

  it('takes it from the person it is about, and not from whoever wrote it', async () => {
    const { vera, ana, reviewId } = await published();
    expect((await report(vera, reviewId, 'fake_or_pressured', 'Me pidió dinero')).statusCode).toBe(
      204,
    );
    const own = await report(ana, reviewId);
    expect(own.statusCode).toBe(409);
    expect(own.json().detail).toBe('OWN_REVIEW');
  });

  it('does not mix it with a report of its answer', async () => {
    const { vera, id, reviewId } = await published();
    await reply(vera, id, 'owner_to_sitter', 'Hubo un atasco');
    const replyId = (await ofSitter(vera)).reviews[0].reply.id;
    const reader = await person('Pepe');
    await reader.call('POST', `/review-replies/${replyId}/reports`, { reason: 'spam' });
    expect((await report(reader, reviewId)).statusCode).toBe(204);
    expect((await report(reader, replyId)).statusCode).toBe(404);
  });

  it('takes one without an account, and never says whether that email had reported it', async () => {
    const { reviewId } = await published();
    inbox.length = 0;
    expect((await visit(reviewId, eva)).statusCode).toBe(204);
    expect((await visit(reviewId, { ...eva, email: 'eva@example.com' })).statusCode).toBe(204);
    expect(await saved(reviewId)).toMatchObject([
      { reporter_id: null, name: 'Eva', email: 'eva@example.com' },
    ]);
    expect(mailTo('eva@example.com')).toHaveLength(1);
  });

  it('keeps quiet when the address left is the one of whoever wrote it', async () => {
    const { ana, reviewId } = await published();
    inbox.length = 0;
    expect((await visit(reviewId, { ...eva, email: ana.email })).statusCode).toBe(204);
    expect(await saved(reviewId)).toEqual([]);
    expect(inbox).toEqual([]);
  });

  it('confirms by email that it arrived, without repeating anything someone wrote', async () => {
    const { reviewId } = await published();
    inbox.length = 0;
    const details = 'Texto que no debe salir';
    await visit(reviewId, { ...eva, name: 'Nombre raro', email: 'leo@example.com', details });
    const [received] = mailTo('leo@example.com');
    expect(received?.subject).toBe('Hemos recibido tu denuncia');
    expect(received?.text).toContain('una valoración');
    expect(received?.text).not.toMatch(/Nombre raro|Texto que no debe|Llegó tarde|respuesta/);
  });

  it('asks who reports without an account, and what happened when the reason needs it', async () => {
    const { reviewId } = await published();
    const status = async (payload: object) => (await visit(reviewId, payload)).statusCode;
    expect(await status({ reason: 'spam' })).toBe(422);
    expect(await status({ ...eva, details: 'x'.repeat(1001) })).toBe(422);
    for (const reason of ['not_this_care', 'fake_or_pressured', 'other']) {
      expect(await status({ ...eva, reason })).toBe(422);
    }
    // Not agreeing with the stars is not a reason (FR-003).
    expect(await status({ ...eva, reason: 'disagree', details: 'Merezco un 5' })).toBe(422);
    expect(await saved(reviewId)).toEqual([]);
  });

  it('does not say that one exists before it can be read', async () => {
    const [vera, ana] = [await sitter('Vera'), await person('Ana')];
    const id = await booked(ana, vera);
    await review(ana, id, 2, 'Todavía no se ve');
    const { rows } = await sql.query('select id from review where booking_id = $1', [id]);
    const hidden = await report(vera, rows[0].id);
    const none = await report(vera, crypto.randomUUID());
    expect(hidden.statusCode).toBe(404);
    expect(hidden.json().detail).toBe(none.json().detail);
  });

  it('is only for the two of them when it is about the owner, which is not public', async () => {
    const { ana, id } = await reviewed();
    const { theirs } = await ofBooking(ana, id);
    expect((await report(await person('Pepe'), theirs.id)).statusCode).toBe(404);
    expect((await visit(theirs.id, eva)).statusCode).toBe(404);
    expect((await report(ana, theirs.id)).statusCode).toBe(204);
  });

  it('takes one with the comment hidden, whose stars are still seen, and not one withdrawn', async () => {
    const { reviewId } = await published();
    await sql.query('update review set comment_hidden_at = now() where id = $1', [reviewId]);
    expect((await visit(reviewId, eva)).statusCode).toBe(204);
    await sql.query('update review set withdrawn_at = now() where id = $1', [reviewId]);
    expect((await visit(reviewId, { ...eva, email: 'leo@example.com' })).statusCode).toBe(404);
  });

  it('stops whoever sends too many from one address', async () => {
    const { reviewId } = await published();
    const codes: number[] = [];
    for (let i = 0; i < 6; i++) {
      codes.push(
        (await visit(reviewId, { ...eva, email: `e${i}@example.com` }, '10.8.8.8')).statusCode,
      );
    }
    expect(codes).toEqual([204, 204, 204, 204, 204, 429]);
  });

  it('goes into the data of whoever made it, and away with their account', async () => {
    const { ana, vera, id, reviewId } = await published();
    const pepe = await person('Pepe');
    await report(pepe, reviewId, 'other', 'Habla de mi casa');
    const exported = async (who: Person) => (await who.call('GET', '/me/export')).json();
    expect((await exported(pepe)).reviewReports).toMatchObject([
      { reviewId, reason: 'other', details: 'Habla de mi casa' },
    ]);
    // Neither the author nor the person it is about finds out through their own data (FR-012).
    for (const one of [ana, vera]) {
      const own = await one.call('GET', '/me/export');
      expect(own.json().reviewReports).toEqual([]);
      expect(own.body).not.toContain('Habla de mi casa');
    }
    // Those about answers stay in their own list.
    await reply(vera, id, 'owner_to_sitter', 'Hubo un atasco');
    const replyId = (await ofSitter(vera)).reviews[0].reply.id;
    await pepe.call('POST', `/review-replies/${replyId}/reports`, { reason: 'spam' });
    const both = await exported(pepe);
    expect(both.reviewReports).toHaveLength(1);
    expect(both.replyReports).toMatchObject([{ replyId, reason: 'spam' }]);

    expect((await pepe.call('DELETE', '/me')).statusCode).toBe(204);
    expect(await saved(reviewId)).toEqual([]);
  });

  it('takes the name and email left without an account away with the review', async () => {
    for (const leaver of ['ana', 'vera'] as const) {
      const all = await published();
      await visit(all.reviewId, eva);
      expect((await all[leaver].call('DELETE', '/me')).statusCode).toBe(204);
      expect(await saved(all.reviewId)).toEqual([]);
    }
  });

  it('forgets the name and email left without an account 6 months after the decision', async () => {
    const all = [];
    for (let i = 0; i < 5; i++) all.push((await published()).reviewId);
    const [due, recent, open, late, hidden] = all as [string, string, string, string, string];
    for (const reviewId of all) await visit(reviewId, eva);
    const resolved = (reviewId: string, ago: string) =>
      sql.query(
        "update text_report set status = 'resolved', updated_at = now() - $2::interval where review_id = $1",
        [reviewId, ago],
      );
    await resolved(due, '6 months 1 day');
    await resolved(recent, '5 months 20 days');
    // Never decided, however long it takes: we still have to answer them.
    await sql.query(
      "update text_report set updated_at = now() - interval '1 year' where review_id = any($1)",
      [[open, hidden]],
    );
    // It arrived while the review was being withdrawn, so no decision ever closed it.
    await sql.query("update review set withdrawn_at = now() - interval '7 months' where id = $1", [
      late,
    ]);
    // With only the comment hidden it can still be decided, so it still waits for an answer.
    await sql.query(
      "update review set comment_hidden_at = now() - interval '7 months' where id = $1",
      [hidden],
    );

    await app.get(ReplyReports).forgetContacts();
    const contact = async (reviewId: string) => {
      const [one] = await saved(reviewId);
      return [one?.name, one?.email, one?.reason];
    };
    const kept = ['Eva', 'eva@example.com', 'personal_data'];
    expect(await contact(due)).toEqual([null, null, 'personal_data']);
    expect(await contact(late)).toEqual([null, null, 'personal_data']);
    expect(await contact(recent)).toEqual(kept);
    expect(await contact(open)).toEqual(kept);
    expect(await contact(hidden)).toEqual(kept);
  }, 30_000);
});
