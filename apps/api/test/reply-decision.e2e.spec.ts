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

describe('deciding about a reported answer', () => {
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

  const publicReviews = async (whom: Person) =>
    (await app.inject({ url: `/v1/sitters/${whom.id}/reviews` })).json();

  /** A finished booking where the sitter has answered; `shown` is the answer as the public page gives it. */
  async function answered() {
    const all = await reviewed();
    await reply(all.vera, all.id, 'owner_to_sitter', 'No sabes tratar a un perro');
    const shown = (await publicReviews(all.vera)).reviews[0].reply as { id: string };
    return { ...all, replyId: shown.id };
  }
  const report = (who: Person, replyId: string, reason = 'offensive', details?: string) =>
    who.call('POST', `/review-replies/${replyId}/reports`, { reason, details });
  async function admin(name: string) {
    const one = await person(name);
    await sql.query('insert into admin (user_id) values ($1)', [one.id]);
    return one;
  }
  const queue = async (who: Person) => (await who.call('GET', '/admin/reply-reports')).json();
  const file = (who: Person, replyId: string) => who.call('GET', `/admin/reply-reports/${replyId}`);
  const reason = 'Insulta a la persona que valoró.';
  const decide = (who: Person, replyId: string, outcome: string, why = reason) =>
    who.call('PUT', `/admin/review-replies/${replyId}/decision`, { outcome, reason: why });
  const recorded = async (replyId: string) =>
    (
      await sql.query('select * from reply_decision where reply_id = $1 order by decided_at', [
        replyId,
      ])
    ).rows;

  it('is not there for someone who is not an administrator', async () => {
    const { ana, replyId } = await answered();
    await report(ana, replyId);
    expect((await ana.call('GET', '/admin/reply-reports')).statusCode).toBe(404);
    expect((await file(ana, replyId)).statusCode).toBe(404);
    expect((await decide(ana, replyId, 'hidden')).statusCode).toBe(404);
    expect(await recorded(replyId)).toEqual([]);
  });

  it('queues each reported answer once, the oldest first, and says which are late', async () => {
    const eva = await admin('Eva');
    const [first, second, unreported] = [await answered(), await answered(), await answered()];
    await report(second.ana, second.replyId);
    await report(first.ana, first.replyId);
    await report(await person('Pepe'), first.replyId, 'spam');
    await sql.query(
      "update reply_report set created_at = now() - interval '49 hours' where reply_id = $1 and reporter_id = $2",
      [first.replyId, first.ana.id],
    );
    const ours = [first.replyId, second.replyId, unreported.replyId];
    const { open } = await queue(eva);
    const found = open.filter((one: { id: string }) => ours.includes(one.id));
    expect(found).toMatchObject([
      { id: first.replyId, reports: 2, overdue: true, authorName: 'Vera' },
      { id: second.replyId, reports: 1, overdue: false },
    ]);
  });

  it('shows the answer, its review and its reports, without saying who made them', async () => {
    const eva = await admin('Eva');
    const { ana, replyId } = await answered();
    await report(ana, replyId, 'other', 'Cuenta cosas de mi casa');
    const seen = await file(eva, replyId);
    expect(seen.json()).toMatchObject({
      reply: { id: replyId, body: 'No sabes tratar a un perro', authorName: 'Vera', hidden: false },
      review: { rating: 3, comment: 'Llegó tarde', authorName: 'Ana' },
      reports: [{ reason: 'other', details: 'Cuenta cosas de mi casa', withAccount: true }],
      decisions: [],
      conflict: false,
    });
    expect(seen.body).not.toContain(ana.id);
    expect(seen.body).not.toContain(ana.email);
    expect((await file(eva, 'no-existe')).statusCode).toBe(404);
  });

  it('hides it with a reason that is kept for good, and leaves the review as it was', async () => {
    const eva = await admin('Eva');
    const { vera, ana, replyId } = await answered();
    await report(ana, replyId);
    await report(await person('Pepe'), replyId);
    const before = (await publicReviews(vera)).rating;
    expect((await decide(eva, replyId, 'hidden', 'corto')).statusCode).toBe(422);
    expect((await decide(eva, replyId, 'hidden', `  ${reason}  `)).statusCode).toBe(204);

    const now = await publicReviews(vera);
    expect(now.reviews[0]).toMatchObject({ rating: 3, comment: 'Llegó tarde', reply: null });
    expect(now.rating).toEqual(before);
    expect(await recorded(replyId)).toMatchObject([
      { outcome: 'hidden', reason, decided_by: eva.id },
    ]);
    // One decision closes every report there was.
    const left = await sql.query(
      "select 1 from reply_report where reply_id = $1 and status = 'open'",
      [replyId],
    );
    expect(left.rowCount).toBe(0);
    const after = await queue(eva);
    expect(after.open.some((one: { id: string }) => one.id === replyId)).toBe(false);
    expect(after.hidden.some((one: { id: string }) => one.id === replyId)).toBe(true);
    await expect(sql.query('update reply_decision set reason = $1', ['otra'])).rejects.toThrow(
      /append-only/,
    );
    await expect(sql.query('delete from reply_decision')).rejects.toThrow(/append-only/);
  });

  it('does not leave in the queue a report that arrived while the answer was being hidden', async () => {
    const eva = await admin('Eva');
    const { ana, replyId } = await answered();
    await report(ana, replyId);
    await decide(eva, replyId, 'hidden');
    // It was readable when they sent it, and hidden when it was saved.
    const late = await person('Pepe');
    await sql.query(
      "insert into reply_report (id, reply_id, reporter_id, reason) values ($1, $2, $3, 'spam')",
      [crypto.randomUUID(), replyId, late.id],
    );
    const { open } = await queue(eva);
    expect(open.some((one: { id: string }) => one.id === replyId)).toBe(false);
  });

  it('keeps it, and a later report opens it again', async () => {
    const eva = await admin('Eva');
    const { vera, ana, replyId } = await answered();
    await report(ana, replyId);
    expect((await decide(eva, replyId, 'kept')).statusCode).toBe(204);
    expect((await publicReviews(vera)).reviews[0].reply).not.toBeNull();
    // Decided: there is nothing to hide until someone reports it again.
    expect((await decide(eva, replyId, 'hidden')).statusCode).toBe(409);
    await report(await person('Pepe'), replyId);
    expect((await decide(eva, replyId, 'hidden')).statusCode).toBe(204);
  });

  it('is shown again only by another administrator', async () => {
    const [eva, leo] = [await admin('Eva'), await admin('Leo')];
    const { vera, ana, replyId } = await answered();
    await report(ana, replyId);
    await decide(eva, replyId, 'hidden');
    expect((await file(eva, replyId)).json()).toMatchObject({ conflict: true });
    expect((await decide(eva, replyId, 'restored')).statusCode).toBe(403);
    expect((await file(leo, replyId)).json()).toMatchObject({
      conflict: false,
      decisions: [{ outcome: 'hidden', byMe: false }],
    });
    expect((await decide(leo, replyId, 'restored')).statusCode).toBe(204);
    expect((await publicReviews(vera)).reviews[0].reply).toMatchObject({ id: replyId });
    expect((await recorded(replyId)).map((one) => one.outcome)).toEqual(['hidden', 'restored']);
  });

  it('is not decided by someone who is part of it', async () => {
    const { vera, ana, replyId } = await answered();
    await report(await person('Pepe'), replyId);
    for (const one of [vera, ana]) {
      await sql.query('insert into admin (user_id) values ($1)', [one.id]);
      expect((await file(one, replyId)).json()).toMatchObject({ conflict: true });
      expect((await decide(one, replyId, 'kept')).statusCode).toBe(403);
    }
  });

  it('takes one decision when two arrive together', async () => {
    const [eva, leo] = [await admin('Eva'), await admin('Leo')];
    const { ana, replyId } = await answered();
    await report(ana, replyId);
    const both = await Promise.all([decide(eva, replyId, 'kept'), decide(leo, replyId, 'hidden')]);
    expect(both.map((one) => one.statusCode).sort()).toEqual([204, 409]);
    expect(await recorded(replyId)).toHaveLength(1);
  });

  const mailTo = (email: string) => inbox.filter((one) => one.to === email);

  it('tells the author and whoever reported it when it is hidden, and who reported it to nobody', async () => {
    const eva = await admin('Eva');
    const { vera, ana, replyId } = await answered();
    await report(ana, replyId, 'other', 'Cuenta cosas de mi casa');
    await app.inject({
      method: 'POST',
      url: `/v1/review-replies/${replyId}/reports`,
      headers: { origin: WEB },
      payload: { reason: 'spam', name: 'Leo', email: 'leo@example.com' },
    });
    inbox.length = 0;
    await decide(eva, replyId, 'hidden');
    expect(inbox.map((one) => one.to).sort()).toEqual(
      [vera.email, ana.email, 'leo@example.com'].sort(),
    );
    const [toAuthor] = mailTo(vera.email);
    expect(toAuthor?.subject).toBe('Hemos ocultado tu respuesta a una valoración');
    expect(toAuthor?.text).toContain('No sabes tratar a un perro');
    expect(toAuthor?.text).toContain(reason);
    expect(toAuthor?.text).toContain('responde a este correo');
    expect(toAuthor?.text).not.toMatch(/Ana|Leo|leo@|Cuenta cosas/);
    expect(toAuthor?.text).not.toContain(ana.email);
    for (const email of [ana.email, 'leo@example.com']) {
      expect(mailTo(email)[0]?.subject).toBe('Hemos ocultado la respuesta que denunciaste');
      expect(mailTo(email)[0]?.text).toContain(reason);
      expect(mailTo(email)[0]?.text).not.toContain('No sabes tratar');
    }
  });

  it('does not tell the author that there was a report when it is kept', async () => {
    const eva = await admin('Eva');
    const { vera, ana, replyId } = await answered();
    await report(ana, replyId);
    inbox.length = 0;
    await decide(eva, replyId, 'kept');
    expect(mailTo(vera.email)).toEqual([]);
    expect(inbox).toMatchObject([
      { to: ana.email, subject: 'Mantenemos la respuesta que denunciaste' },
    ]);
  });

  it('tells both sides when it is shown again', async () => {
    const [eva, leo] = [await admin('Eva'), await admin('Leo')];
    const { vera, ana, replyId } = await answered();
    await report(ana, replyId);
    await decide(eva, replyId, 'hidden');
    inbox.length = 0;
    await decide(leo, replyId, 'restored', 'Revisado: solo es una opinión dura.');
    expect(mailTo(vera.email)).toMatchObject([
      { subject: 'Tu respuesta a una valoración vuelve a verse' },
    ]);
    // They were told it was hidden, and it is not any more.
    expect(mailTo(ana.email)).toMatchObject([
      { subject: 'La respuesta que denunciaste vuelve a verse' },
    ]);
  });

  it('sends nothing when the decision is refused', async () => {
    const eva = await admin('Eva');
    const { ana, replyId } = await answered();
    await report(ana, replyId);
    inbox.length = 0;
    await decide(eva, replyId, 'hidden', 'corto');
    await decide(eva, replyId, 'restored');
    expect(inbox).toEqual([]);
  });

  it('cannot be hidden without a reason any other way', async () => {
    const eva = await admin('Eva');
    const { id } = await answered();
    const old = await eva.call('PUT', `/admin/bookings/${id}/reviews/owner_to_sitter/reply/hidden`);
    expect(old.statusCode).toBe(404);
    expect(old.json().detail).not.toBe('NOT_FOUND');
  });
});
