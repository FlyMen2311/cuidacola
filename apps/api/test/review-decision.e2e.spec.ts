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

describe('deciding about a reported review', () => {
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

  const ofSitter = async (whom: Person) =>
    (await app.inject({ url: `/v1/sitters/${whom.id}/reviews` })).json();
  async function admin(name: string) {
    const one = await person(name);
    await sql.query('insert into admin (user_id) values ($1)', [one.id]);
    return one;
  }
  const report = (who: Person, reviewId: string, reason = 'offensive', details?: string) =>
    who.call('POST', `/reviews/${reviewId}/reports`, { reason, details });
  /** What the owner wrote about the sitter, reported by the sitter. */
  async function reported() {
    const all = await reviewed();
    const reviewId = (await ofSitter(all.vera)).reviews[0].id as string;
    await report(all.vera, reviewId, 'fake_or_pressured', 'Me pidió dinero');
    return { ...all, reviewId };
  }
  const queue = async (who: Person) => (await who.call('GET', '/admin/review-reports')).json();
  const file = (who: Person, id: string) => who.call('GET', `/admin/review-reports/${id}`);
  const reason = 'Insulta al cuidador en vez de contar el cuidado.';
  const decide = (who: Person, id: string, outcome: string, more: object = {}) =>
    who.call('PUT', `/admin/reviews/${id}/decision`, { outcome, reason, ...more });
  const withdraw = (who: Person, id: string) =>
    decide(who, id, 'withdrawn', { cause: 'pressured' });
  const recorded = async (id: string) =>
    (
      await sql.query(
        "select * from text_decision where target = 'review' and target_id = $1 order by decided_at",
        [id],
      )
    ).rows;
  const inQueue = async (who: Person, id: string) =>
    (await queue(who)).open.find((one: { id: string }) => one.id === id);

  it('is not there for someone who is not an administrator', async () => {
    const { vera, reviewId } = await reported();
    expect((await vera.call('GET', '/admin/review-reports')).statusCode).toBe(404);
    expect((await file(vera, reviewId)).statusCode).toBe(404);
    expect((await decide(vera, reviewId, 'kept')).statusCode).toBe(404);
  });

  it('queues each reported review once, the oldest first, and says which are late', async () => {
    const eva = await admin('Eva');
    const [first, second] = [await reported(), await reported()];
    await report(await person('Pepe'), first.reviewId);
    await sql.query(
      "update text_report set created_at = now() - interval '49 hours' where review_id = $1",
      [second.reviewId],
    );
    const mine = (await queue(eva)).open.filter((one: { id: string }) =>
      [first.reviewId, second.reviewId].includes(one.id),
    );
    expect(mine).toMatchObject([
      { id: second.reviewId, reports: 1, overdue: true },
      {
        id: first.reviewId,
        rating: 3,
        comment: 'Llegó tarde',
        authorName: 'Ana',
        subjectName: 'Vera',
        reports: 2,
        overdue: false,
      },
    ]);
  });

  it('shows what helps to decide: the booking, the answer, who complains and the rating', async () => {
    const eva = await admin('Eva');
    const { vera, ana, id, reviewId } = await reported();
    await reply(vera, id, 'owner_to_sitter', 'Hubo un atasco');
    await report(await person('Pepe'), reviewId);
    const other = await person('Otra');
    const second = await booked(other, vera);
    await review(other, second, 5);
    await review(vera, second, 5);
    await sql.query(
      `insert into dispute (booking_id, opened_by, reason, description, respond_by)
       values ($1, $2, 'other', 'No vino', now())`,
      [id, ana.id],
    );
    const seen = (await file(eva, reviewId)).json();
    const day = addDays(today(), -2);
    expect(seen).toMatchObject({
      review: {
        id: reviewId,
        rating: 3,
        comment: 'Llegó tarde',
        commentHidden: false,
        withdrawn: false,
        authorName: 'Ana',
        subjectName: 'Vera',
      },
      reply: { body: 'Hubo un atasco', hidden: false },
      booking: {
        service: 'walks',
        from: day,
        to: day,
        payment: 'released',
        dispute: { reason: 'other', status: 'open', byAuthor: true },
      },
      rating: { with: { average: 4, count: 2 }, without: { average: 5, count: 1 } },
      reports: [
        { reason: 'fake_or_pressured', details: 'Me pidió dinero', bySubject: true, open: true },
        { reason: 'offensive', bySubject: false },
      ],
      decisions: [],
      options: ['kept', 'comment_hidden', 'withdrawn'],
      conflict: false,
    });
    // Nobody who decides needs to know who a reader is.
    expect(JSON.stringify(seen.reports)).not.toMatch(/Pepe|@example/);
    expect((await file(eva, crypto.randomUUID())).statusCode).toBe(404);
  });

  it('hides the comment and keeps the stars, with a reason that is kept for good', async () => {
    const eva = await admin('Eva');
    const { vera, reviewId } = await reported();
    expect((await decide(eva, reviewId, 'comment_hidden')).statusCode).toBe(204);
    expect(await ofSitter(vera)).toMatchObject({
      rating: { average: 3, count: 1 },
      reviews: [{ comment: null, commentHidden: true }],
    });
    expect(await recorded(reviewId)).toMatchObject([
      { decided_by: eva.id, outcome: 'comment_hidden', reason, cause: null, rating: 3 },
    ]);
    expect(await inQueue(eva, reviewId)).toBeUndefined();
    const measured = (await queue(eva)).measured.find((one: { id: string }) => one.id === reviewId);
    // The team still reads what it hid.
    expect(measured).toMatchObject({
      comment: 'Llegó tarde',
      commentHidden: true,
      withdrawn: false,
    });
  });

  it('withdraws it with its stars, only saying why', async () => {
    const eva = await admin('Eva');
    const { vera, reviewId } = await reported();
    const without = await decide(eva, reviewId, 'withdrawn');
    expect(without.statusCode).toBe(422);
    expect(without.json().detail).toBe('CAUSE_REQUIRED');
    expect((await decide(eva, reviewId, 'withdrawn', { cause: 'ugly' })).statusCode).toBe(422);
    expect((await withdraw(eva, reviewId)).statusCode).toBe(204);
    expect(await ofSitter(vera)).toMatchObject({ rating: null, reviews: [] });
    expect(await recorded(reviewId)).toMatchObject([
      { outcome: 'withdrawn', cause: 'pressured', rating: 3 },
    ]);
    expect((await file(eva, reviewId)).json()).toMatchObject({
      review: { withdrawn: true, comment: 'Llegó tarde' },
      rating: { with: { average: 3, count: 1 }, without: null },
      options: [],
      conflict: true,
    });
  });

  it('keeps it, and a later report opens it again', async () => {
    const eva = await admin('Eva');
    const { vera, reviewId } = await reported();
    // A cause says nothing about a review that stays.
    expect((await decide(eva, reviewId, 'kept', { cause: 'fake' })).statusCode).toBe(204);
    expect(await recorded(reviewId)).toMatchObject([{ outcome: 'kept', cause: null }]);
    expect((await ofSitter(vera)).reviews).toHaveLength(1);
    expect((await decide(eva, reviewId, 'kept')).json().detail).toBe('ALREADY_DECIDED');
    await report(await person('Pepe'), reviewId);
    expect(await inQueue(eva, reviewId)).toMatchObject({ reports: 1 });
  });

  it('may still withdraw one whose comment is hidden, when it is reported again', async () => {
    const eva = await admin('Eva');
    const { vera, reviewId } = await reported();
    await decide(eva, reviewId, 'comment_hidden');
    await report(await person('Pepe'), reviewId, 'not_this_care', 'Habla de otro perro');
    expect(await inQueue(eva, reviewId)).toMatchObject({ commentHidden: true });
    expect((await decide(eva, reviewId, 'comment_hidden')).statusCode).toBe(409);
    expect((await withdraw(eva, reviewId)).statusCode).toBe(204);
    expect((await ofSitter(vera)).rating).toBeNull();
  });

  it('comes back whole, and only another administrator may do it', async () => {
    const [eva, leo] = [await admin('Eva'), await admin('Leo')];
    const { vera, reviewId } = await reported();
    await decide(eva, reviewId, 'comment_hidden');
    await report(await person('Pepe'), reviewId);
    await withdraw(eva, reviewId);
    expect((await decide(eva, reviewId, 'restored')).statusCode).toBe(403);
    expect((await file(leo, reviewId)).json()).toMatchObject({
      options: ['restored'],
      conflict: false,
    });
    expect((await decide(leo, reviewId, 'restored')).statusCode).toBe(204);
    expect(await ofSitter(vera)).toMatchObject({
      rating: { average: 3, count: 1 },
      reviews: [{ comment: 'Llegó tarde', commentHidden: false }],
    });
  });

  it('is not decided by someone who wrote it or received it', async () => {
    const { vera, ana, reviewId } = await reported();
    for (const one of [vera, ana]) {
      await sql.query('insert into admin (user_id) values ($1)', [one.id]);
      expect((await file(one, reviewId)).json()).toMatchObject({ options: [], conflict: true });
      expect((await decide(one, reviewId, 'kept')).statusCode).toBe(403);
    }
  });

  it('has no comment to hide when there are only stars', async () => {
    const eva = await admin('Eva');
    const [vera, ana] = [await sitter('Vera'), await person('Ana')];
    const id = await booked(ana, vera);
    await review(ana, id, 1);
    await review(vera, id, 5);
    const reviewId = (await ofSitter(vera)).reviews[0].id;
    await report(vera, reviewId);
    const refused = await decide(eva, reviewId, 'comment_hidden');
    expect(refused.statusCode).toBe(409);
    expect(refused.json().detail).toBe('NO_COMMENT');
  });

  it('takes one decision when two arrive together', async () => {
    const [eva, leo] = [await admin('Eva'), await admin('Leo')];
    const { reviewId } = await reported();
    const both = await Promise.all([decide(eva, reviewId, 'kept'), withdraw(leo, reviewId)]);
    expect(both.map((one) => one.statusCode).sort()).toEqual([204, 409]);
    expect(await recorded(reviewId)).toHaveLength(1);
  });

  it('leaves the reports of its answer alone, and needs a written reason', async () => {
    const eva = await admin('Eva');
    const { vera, ana, id, reviewId } = await reported();
    await reply(vera, id, 'owner_to_sitter', 'Hubo un atasco');
    const replyId = (await ofSitter(vera)).reviews[0].reply.id;
    await ana.call('POST', `/review-replies/${replyId}/reports`, { reason: 'spam' });
    expect((await decide(eva, reviewId, 'kept', { reason: 'Corto' })).statusCode).toBe(422);
    await decide(eva, reviewId, 'kept');
    const replies = (await eva.call('GET', '/admin/reply-reports')).json().open;
    expect(replies.some((one: { id: string }) => one.id === replyId)).toBe(true);
  });

  const mailTo = (email: string) => inbox.filter((one) => one.to === email);
  /** Reported by someone without an account, and not by the person it is about. */
  async function reportedByVisitor(email: string) {
    const all = await reviewed();
    const reviewId = (await ofSitter(all.vera)).reviews[0].id as string;
    await app.inject({
      method: 'POST',
      url: `/v1/reviews/${reviewId}/reports`,
      headers: { origin: WEB },
      payload: { name: 'Eva', email, reason: 'other', details: 'Un detalle privado' },
    });
    inbox.length = 0;
    return { ...all, reviewId };
  }

  it('tells the author why their comment is hidden, that the stars count and how to complain', async () => {
    const eva = await admin('Eva');
    const { vera, ana, reviewId } = await reportedByVisitor('mira1@example.com');
    await decide(eva, reviewId, 'comment_hidden');
    const [mail, ...more] = mailTo(ana.email);
    expect(more).toEqual([]);
    expect(mail?.subject).toBe('Hemos ocultado el comentario de tu valoración');
    expect(mail?.text).toContain('«Llegó tarde»');
    expect(mail?.text).toContain(reason);
    expect(mail?.text).toMatch(/estrellas.*siguen/);
    expect(mail?.text).toContain('responde a este correo');
    // Never that of who reported it, nor what they said.
    expect(mail?.text).not.toMatch(/mira1|Eva|Un detalle privado/);
    const [told] = mailTo('mira1@example.com');
    expect(told?.text).toContain(reason);
    // Without an account, anyone may have left that address: not a word of the review.
    expect(told?.text).not.toMatch(/Llegó tarde|Ana|Vera|Un detalle privado/);
    // Their rating is the same, so there is nothing to tell them.
    expect(mailTo(vera.email)).toEqual([]);
  });

  it('tells the three of them when it is withdrawn', async () => {
    const eva = await admin('Eva');
    const { vera, ana, reviewId } = await reportedByVisitor('mira2@example.com');
    await withdraw(eva, reviewId);
    const [author] = mailTo(ana.email);
    expect(author?.subject).toBe('Hemos retirado tu valoración');
    expect(author?.text).toMatch(/3 de 5/);
    expect(author?.text).toContain('«Llegó tarde»');
    expect(author?.text).toContain('se escribió bajo presión');
    expect(author?.text).toContain(reason);
    expect(author?.text).toContain('responde a este correo');
    const [subject, ...more] = mailTo(vera.email);
    expect(more).toEqual([]);
    expect(subject?.subject).toBe('Tu nota en Cuidacola ha cambiado');
    expect(subject?.text).toContain('Ana');
    expect(subject?.text).not.toContain('mira2');
    expect(mailTo('mira2@example.com')).toHaveLength(1);
  });

  it('writes once to the person it is about when they are who reported it', async () => {
    const eva = await admin('Eva');
    const { vera, reviewId } = await reported();
    inbox.length = 0;
    await withdraw(eva, reviewId);
    const mails = mailTo(vera.email);
    expect(mails).toHaveLength(1);
    expect(mails[0]?.subject).toBe('Hemos retirado la valoración que denunciaste');
    expect(mails[0]?.text).toMatch(/no cuenta en la nota/);
  });

  it('does not tell the author that there was a report when it is kept', async () => {
    const eva = await admin('Eva');
    const { vera, ana, reviewId } = await reported();
    inbox.length = 0;
    await decide(eva, reviewId, 'kept');
    expect(mailTo(ana.email)).toEqual([]);
    expect(mailTo(vera.email)[0]?.subject).toBe('Mantenemos la valoración que denunciaste');
  });

  it('tells them when it is back, and the person it is about only if their rating changes', async () => {
    const [eva, leo] = [await admin('Eva'), await admin('Leo')];
    const hidden = await reportedByVisitor('mira3@example.com');
    await decide(eva, hidden.reviewId, 'comment_hidden');
    inbox.length = 0;
    await decide(leo, hidden.reviewId, 'restored');
    expect(mailTo(hidden.ana.email)[0]?.subject).toBe('Tu valoración vuelve a verse completa');
    expect(mailTo('mira3@example.com')).toHaveLength(1);
    expect(mailTo(hidden.vera.email)).toEqual([]);

    const gone = await reportedByVisitor('mira4@example.com');
    await withdraw(eva, gone.reviewId);
    inbox.length = 0;
    await decide(leo, gone.reviewId, 'restored');
    expect(mailTo(gone.ana.email)).toHaveLength(1);
    expect(mailTo(gone.vera.email)[0]?.subject).toBe('Tu nota en Cuidacola ha cambiado');
  });

  it('says only the stars when there was no comment, and sends nothing if it is refused', async () => {
    const eva = await admin('Eva');
    const [vera, ana] = [await sitter('Vera'), await person('Ana')];
    const id = await booked(ana, vera);
    await review(ana, id, 1);
    await review(vera, id, 5);
    const reviewId = (await ofSitter(vera)).reviews[0].id;
    await report(vera, reviewId);
    inbox.length = 0;
    await decide(eva, reviewId, 'comment_hidden');
    await decide(eva, reviewId, 'withdrawn');
    expect(inbox).toEqual([]);
    await withdraw(eva, reviewId);
    expect(mailTo(ana.email)[0]?.text).toMatch(/1 de 5/);
    expect(mailTo(ana.email)[0]?.text).not.toMatch(/«|null/);
  });
});
