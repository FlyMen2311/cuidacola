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

describe('reporting an answer to a review', () => {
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
        // One address each, or the limit of reports would count everyone together.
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

  const publicReviews = async (whom: Person) =>
    (await app.inject({ url: `/v1/sitters/${whom.id}/reviews` })).json();
  const state = async (who: Person, id: string) =>
    (await who.call('GET', `/me/bookings/${id}/review`)).json();

  /** A finished booking where the sitter has answered; `shown` is the answer as the public page gives it. */
  async function answered() {
    const all = await reviewed();
    await reply(all.vera, all.id, 'owner_to_sitter', 'No sabes tratar a un perro');
    const shown = (await publicReviews(all.vera)).reviews[0].reply as { id: string };
    return { ...all, replyId: shown.id };
  }
  const report = (who: Person, replyId: string, reason = 'offensive', details?: string) =>
    who.call('POST', `/review-replies/${replyId}/reports`, { reason, details });
  let visitors = 0;
  const visit = (replyId: string, payload: object, remoteAddress = `10.9.${++visitors}.1`) =>
    app.inject({
      method: 'POST',
      url: `/v1/review-replies/${replyId}/reports`,
      headers: { origin: WEB },
      remoteAddress,
      payload,
    });
  const eva = { name: 'Eva', email: 'Eva@Example.com', reason: 'personal_data' };
  const saved = async (replyId: string) =>
    (await sql.query('select * from reply_report where reply_id = $1', [replyId])).rows;

  it('takes a report from someone who has nothing to do with the booking, once', async () => {
    const { vera, replyId } = await answered();
    const reader = await person('Pepe');
    expect((await report(reader, replyId)).statusCode).toBe(204);
    expect(await saved(replyId)).toMatchObject([
      { reporter_id: reader.id, reason: 'offensive', status: 'open', name: null, email: null },
    ]);
    const again = await report(reader, replyId, 'spam');
    expect(again.statusCode).toBe(409);
    expect(again.json().detail).toBe('ALREADY_REPORTED');
    // Nothing is hidden by a report, however many there are.
    expect((await publicReviews(vera)).reviews[0].reply).not.toBeNull();
  });

  it('takes one without an account, and never says whether that email had reported it', async () => {
    const { replyId } = await answered();
    expect((await visit(replyId, eva)).statusCode).toBe(204);
    // The same answer as the first time: otherwise the author could try emails and find out who it was.
    expect((await visit(replyId, { ...eva, email: 'eva@example.com' })).statusCode).toBe(204);
    expect(await saved(replyId)).toMatchObject([
      { reporter_id: null, name: 'Eva', email: 'eva@example.com' },
    ]);
  });

  const mailTo = (email: string) => inbox.filter((one) => one.to === email);

  it('confirms by email that it arrived, once, without repeating anything someone wrote', async () => {
    const { ana, replyId } = await answered();
    inbox.length = 0;
    await report(ana, replyId, 'other', 'Cuenta cosas de mi casa');
    await report(ana, replyId, 'spam');
    expect(mailTo(ana.email)).toHaveLength(1);
    expect(mailTo(ana.email)[0]?.subject).toBe('Hemos recibido tu denuncia');

    // Anyone can write the address of somebody else: it must not be a way to send them insults.
    const details = 'Texto que no debe salir';
    const leo = { ...eva, name: 'Nombre raro', email: 'Leo@Example.com', details };
    await visit(replyId, leo);
    await visit(replyId, leo);
    const [received, ...more] = mailTo('leo@example.com');
    expect(more).toEqual([]);
    expect(received?.text).not.toMatch(/Nombre raro|Texto que no debe|No sabes tratar/);
  });

  it('keeps quiet when the address left is the one of the author of the answer', async () => {
    const { vera, replyId } = await answered();
    inbox.length = 0;
    // Answered as any other: saying no would tell whose address it is.
    expect((await visit(replyId, { ...eva, email: vera.email })).statusCode).toBe(204);
    expect(await saved(replyId)).toEqual([]);
    expect(inbox).toEqual([]);
  });

  it('asks who reports when there is no account, and what happened when no reason fits', async () => {
    const { replyId } = await answered();
    expect((await visit(replyId, { reason: 'spam' })).statusCode).toBe(422);
    expect((await visit(replyId, { ...eva, email: 'nada' })).statusCode).toBe(422);
    expect((await visit(replyId, { ...eva, reason: 'other' })).statusCode).toBe(422);
    expect((await visit(replyId, { ...eva, reason: 'feo' })).statusCode).toBe(422);
    expect((await visit(replyId, { ...eva, details: 'x'.repeat(1001) })).statusCode).toBe(422);
    expect(await saved(replyId)).toEqual([]);
  });

  it('does not take the name and email sent by someone with an account', async () => {
    const { replyId } = await answered();
    const reader = await person('Pepe');
    await reader.call('POST', `/review-replies/${replyId}/reports`, eva);
    expect(await saved(replyId)).toMatchObject([{ reporter_id: reader.id, email: null }]);
  });

  it('does not let the author report their own answer, and lets who reported the booking do it', async () => {
    const { vera, ana, id, replyId } = await answered();
    const own = await report(vera, replyId);
    expect(own.statusCode).toBe(409);
    expect(own.json().detail).toBe('OWN_REPLY');
    await ana.call('POST', `/me/bookings/${id}/report`, { reason: 'harassment', details: null });
    expect((await report(ana, replyId)).statusCode).toBe(204);
  });

  it('is as if there were nothing when the answer cannot be read', async () => {
    const { vera, ana, id, replyId } = await answered();
    expect((await visit('no-existe', eva)).statusCode).toBe(404);
    // What an owner answers is only seen by the two sides of the booking.
    await reply(ana, id, 'sitter_to_owner', 'Gracias a ti');
    const private_ = (await state(vera, id)).mine.reply.id;
    expect((await visit(private_, eva)).statusCode).toBe(404);
    expect((await report(await person('Pepe'), private_)).statusCode).toBe(404);
    expect((await report(vera, private_)).statusCode).toBe(204);
    await sql.query('update review_reply set hidden_at = now() where id = $1', [replyId]);
    expect((await visit(replyId, eva)).statusCode).toBe(404);
  });

  it('slows down whoever sends many from the same address', async () => {
    const { replyId } = await answered();
    const codes: number[] = [];
    for (let n = 0; n < 6; n++) {
      const sent = { ...eva, email: `eva${n}@example.com` };
      codes.push((await visit(replyId, sent, '10.10.10.10')).statusCode);
    }
    expect(codes).toEqual([204, 204, 204, 204, 204, 429]);
  });

  it('goes into the data of whoever made it, and away with their account', async () => {
    const { vera, replyId } = await answered();
    const pepe = await person('Pepe');
    await report(pepe, replyId, 'other', 'Habla de mi casa');
    const exported = async (who: Person) =>
      (await who.call('GET', '/me/export')).json().replyReports;
    expect(await exported(pepe)).toMatchObject([
      { replyId, reason: 'other', details: 'Habla de mi casa' },
    ]);
    // The author does not find out through their own data (FR-015).
    const own = await vera.call('GET', '/me/export');
    expect(own.json().replyReports).toEqual([]);
    expect(own.body).not.toContain('Habla de mi casa');

    expect((await pepe.call('DELETE', '/me')).statusCode).toBe(204);
    expect(await saved(replyId)).toEqual([]);
  });

  it('takes the name and email left without an account away with the answer', async () => {
    const { vera, replyId } = await answered();
    await visit(replyId, eva);
    expect((await vera.call('DELETE', '/me')).statusCode).toBe(204);
    expect(await saved(replyId)).toEqual([]);
  });

  it('forgets the name and email left without an account 6 months after the decision', async () => {
    const [due, recent, open, late] = [
      await answered(),
      await answered(),
      await answered(),
      await answered(),
    ];
    for (const { replyId } of [due, recent, open, late]) await visit(replyId, eva);
    const resolved = (replyId: string, ago: string) =>
      sql.query(
        "update reply_report set status = 'resolved', updated_at = now() - $2::interval where reply_id = $1",
        [replyId, ago],
      );
    await resolved(due.replyId, '6 months 1 day');
    await resolved(recent.replyId, '5 months 20 days');
    // Never decided, however long it takes: we still have to answer them.
    await sql.query(
      "update reply_report set created_at = now() - interval '1 year', updated_at = now() - interval '1 year' where reply_id = $1",
      [open.replyId],
    );
    // It arrived while the answer was being hidden, so no decision ever closed it.
    await sql.query(
      "update review_reply set hidden_at = now() - interval '7 months' where id = $1",
      [late.replyId],
    );

    await app.get(ReplyReports).forgetContacts();
    const contact = async ({ replyId }: { replyId: string }) => {
      const [one] = await saved(replyId);
      return [one?.name, one?.email, one?.reason];
    };
    expect(await contact(due)).toEqual([null, null, 'personal_data']);
    expect(await contact(late)).toEqual([null, null, 'personal_data']);
    expect(await contact(recent)).toEqual(['Eva', 'eva@example.com', 'personal_data']);
    expect(await contact(open)).toEqual(['Eva', 'eva@example.com', 'personal_data']);
  });
});
