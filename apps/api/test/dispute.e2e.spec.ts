import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { addDays, today } from '../src/modules/bookings/domain/dates.js';
import { Disputes } from '../src/modules/disputes/application/disputes.js';
import { type Mail, Mailer } from '../src/modules/identity/application/mailer.port.js';
import { LedgerBalances } from '../src/modules/payments/application/ledger-balances.port.js';
import { difference } from '../src/modules/payments/application/ledger-check.js';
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
  /** What the list of bookings and the booking itself say about it: the two have to agree. */
  const toAnswer = async (who: Person, id: string) => {
    const { bookings } = (await who.call('GET', '/me/bookings')).json();
    const listed = bookings.find((one: { id: string }) => one.id === id).disputeToAnswer;
    expect((await who.call('GET', `/me/bookings/${id}`)).json().disputeToAnswer).toBe(listed);
    return listed;
  };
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
  }, 30_000); // three bookings, six sign-ups: close to the default limit when the machine is busy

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

    await vi.waitFor(() =>
      expect(mailsTo(sitter).at(-1)?.subject).toContain('Ana ha abierto una disputa'),
    );
    expect(mailsTo(sitter).at(-1)?.text).toMatch(
      /^\S+ con Ana, .*\n\n.*Puedes dar tu versión hasta/,
    );
    // The reason and the words of the other side are read in the app.
    expect(mailsTo(sitter).at(-1)?.text).not.toContain('No vino a recoger');

    // The money stays where it is, even after the time to complain would have passed.
    expect(await state(owner, id)).toMatchObject({ status: 'held', frozen: true });
    await moveTo(id, -10);
    expect(await app.get(Payments).settle(id)).toBe(0);
    expect(await state(sitter, id)).toMatchObject({ status: 'held', frozen: true });
  });

  it('does not write to an account that is gone', async () => {
    const [gone, here] = [await paidAndOver(1), await paidAndOver(1)];
    await sql.query('update "user" set deleted_at = now() where id = $1', [gone.sitter.id]);
    inbox.length = 0;
    expect((await open(gone.owner, gone.id)).statusCode).toBe(204);
    expect((await open(here.owner, here.id)).statusCode).toBe(204);
    await vi.waitFor(() => expect(mailsTo(here.sitter)).toHaveLength(1));
    expect(mailsTo(gone.sitter)).toEqual([]);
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
    await vi.waitFor(() =>
      expect(mailsTo(owner).at(-1)?.subject).toContain('Vera ha dado su versión'),
    );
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

  it('says in the bookings whose turn it is to answer, and only while there is time', async () => {
    const { owner, sitter, id } = await paidAndOver(1);
    expect(await toAnswer(owner, id)).toBe(false);
    expect(await toAnswer(sitter, id)).toBe(false);

    await open(owner, id);
    expect(await toAnswer(owner, id)).toBe(false);
    expect(await toAnswer(sitter, id)).toBe(true);

    const respondBy = (change: string) =>
      sql.query(`update dispute set respond_by = now() ${change} where booking_id = $1`, [id]);
    await respondBy("- interval '1 minute'");
    expect(await toAnswer(sitter, id)).toBe(false);
    await respondBy("+ interval '1 hour'");
    expect(await toAnswer(sitter, id)).toBe(true);

    await respond(sitter, id);
    expect(await toAnswer(sitter, id)).toBe(false);

    // Opened by the sitter, it is the owner who has to answer, until it is decided without them.
    const other = await paidAndOver(1);
    await open(other.sitter, other.id);
    expect(await toAnswer(other.owner, other.id)).toBe(true);
    expect(await toAnswer(other.sitter, other.id)).toBe(false);
    await sql.query(`update dispute set status = 'decided' where booking_id = $1`, [other.id]);
    expect(await toAnswer(other.owner, other.id)).toBe(false);
  }, 30_000);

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

  describe('deciding', () => {
    const reason = 'Los mensajes del chat prueban lo que pasó.';
    async function admin() {
      const one = await person('Pablo');
      await sql.query('insert into admin (user_id) values ($1)', [one.id]);
      return one;
    }
    const decide = (who: Person, id: string, body: object) =>
      who.call('PUT', `/admin/disputes/${id}/decision`, body);
    const moneyOf = async (id: string) =>
      (await sql.query('select * from payment where booking_id = $1', [id])).rows[0];
    /** The movements of the money, with the round of the decision that moved each one (spec 022). */
    const ledgerOf = async (id: string) =>
      (
        await sql.query(
          `select e.kind, e.amount_cents as "amountCents", e.cause, d.round
           from ledger_entry e left join dispute_decision d on d.id = e.decision_id
           where e.booking_id = $1 order by e.kind`,
          [id],
        )
      ).rows;
    const heldEntry = { kind: 'held', amountCents: 950, cause: 'checkout', round: null };
    /** Time passes: the first decisions whose days to be reviewed are over get applied. */
    const afterTheReview = () =>
      app.get(Disputes).settle(new Date(Date.now() + 8 * 24 * 60 * 60_000));
    const askReview = (who: Person, id: string) =>
      who.call('PUT', `/me/bookings/${id}/dispute/review`);
    async function disputed() {
      const found = await paidAndOver(1);
      await found.owner.call('POST', `/me/bookings/${found.id}/messages`, {
        body: 'Te espero a las cinco en la puerta.',
      });
      expect((await open(found.owner, found.id)).statusCode).toBe(204);
      await respond(found.sitter, found.id);
      return found;
    }

    it('shows the queue and the whole file to an administrator, and nothing to anybody else', async () => {
      const { owner, id } = await disputed();
      const boss = await admin();
      const queue = (await boss.call('GET', '/admin/disputes')).json();
      expect(queue.disputes.map((one: { bookingId: string }) => one.bookingId)).toContain(id);
      const file = (await boss.call('GET', `/admin/disputes/${id}`)).json();
      expect(file).toMatchObject({
        dispute: {
          reason: 'no_show',
          openedBy: 'owner',
          response: 'Yo estuve allí a la hora acordada.',
        },
        booking: { ownerName: 'Ana', sitterName: 'Vera', totalCents: 950 },
        payment: { status: 'held', amountCents: 950 },
        decisions: [],
      });
      expect(file.chat.at(-1)).toMatchObject({
        from: 'owner',
        body: 'Te espero a las cinco en la puerta.',
      });
      expect((await owner.call('GET', '/admin/disputes')).statusCode).toBe(404);
      expect((await owner.call('GET', `/admin/disputes/${id}`)).statusCode).toBe(404);
      expect((await decide(owner, id, { outcome: 'refund', reason })).statusCode).toBe(404);
    });

    it('gives it all to the sitter, all back to the owner, or shares it, once the time to review is over', async () => {
      const boss = await admin();
      const sitterWins = await disputed();
      const ownerWins = await disputed();
      const shared = await disputed();
      expect((await decide(boss, sitterWins.id, { outcome: 'release', reason })).statusCode).toBe(
        204,
      );
      expect((await decide(boss, ownerWins.id, { outcome: 'refund', reason })).statusCode).toBe(
        204,
      );
      expect(
        (await decide(boss, shared.id, { outcome: 'split', refundCents: 400, reason })).statusCode,
      ).toBe(204);
      // Nothing moves while somebody could still ask for a review.
      for (const one of [sitterWins, ownerWins, shared]) {
        expect(await moneyOf(one.id)).toMatchObject({ status: 'held' });
        expect(await ledgerOf(one.id)).toEqual([heldEntry]);
      }
      await afterTheReview();
      expect(await moneyOf(sitterWins.id)).toMatchObject({
        status: 'released',
        refund_cents: 0,
        payout_cents: 807,
      });
      expect(await moneyOf(ownerWins.id)).toMatchObject({
        status: 'refunded',
        refund_cents: 950,
        payout_cents: 0,
        fee_cents: 0,
      });
      const money = await moneyOf(shared.id);
      expect(money).toMatchObject({ status: 'partly_refunded', refund_cents: 400 });
      expect(money.refund_cents + money.fee_cents + money.payout_cents).toBe(950);
      // Each movement names the first decision, the one applied.
      const decided = (kind: string, amountCents: number) => ({
        kind,
        amountCents,
        cause: 'dispute',
        round: 1,
      });
      expect(await ledgerOf(sitterWins.id)).toEqual([
        decided('fee', 143),
        heldEntry,
        decided('payout', 807),
      ]);
      expect(await ledgerOf(ownerWins.id)).toEqual([heldEntry, decided('refund', 950)]);
      expect(await ledgerOf(shared.id)).toEqual([
        decided('fee', money.fee_cents),
        heldEntry,
        decided('payout', money.payout_cents),
        decided('refund', 400),
      ]);
      // Applying it again moves nothing: the money has only one way out.
      expect(await afterTheReview()).toBe(0);
      expect(await ledgerOf(shared.id)).toHaveLength(4);
    });

    it('closes the dispute, tells both sides and shows them what was decided', async () => {
      const boss = await admin();
      const { owner, sitter, id } = await disputed();
      inbox.length = 0;
      await decide(boss, id, { outcome: 'split', refundCents: 400, reason });
      await vi.waitFor(() => {
        for (const who of [owner, sitter]) {
          const mail = mailsTo(who).find((one) =>
            one.subject.includes('Hemos decidido la disputa'),
          );
          expect(mail?.text).toContain(reason);
          expect(mail?.text).toMatch(/^\S+ con (Ana|Vera), /);
        }
      });
      expect(mailsTo(owner).at(-1)?.text).toContain('Se te devuelven');
      expect(mailsTo(owner).at(-1)?.text).toContain('pedir una revisión');
      expect(mailsTo(sitter).at(-1)?.text).toContain('Recibirás');
      const seenByOwner = await seen(owner, id);
      expect(seenByOwner.dispute.status).toBe('decided');
      expect(seenByOwner.canRequestReview).toBe(true);
      expect(seenByOwner.reviewUntil).toBeTruthy();
      expect(seenByOwner.decision).toMatchObject({
        round: 1,
        outcome: 'split',
        refundCents: 400,
        reason,
      });
      await afterTheReview();
      const applied = await seen(owner, id);
      expect(applied.dispute.status).toBe('resolved');
      expect(applied.canRequestReview).toBe(false);
      expect(
        (await boss.call('GET', '/admin/disputes'))
          .json()
          .disputes.map((one: { bookingId: string }) => one.bookingId),
      ).not.toContain(id);
    });

    it('is decided once, and the money is never moved twice', async () => {
      const boss = await admin();
      const other = await admin();
      const { id } = await disputed();
      const results = await Promise.all([
        decide(boss, id, { outcome: 'refund', reason }),
        decide(other, id, { outcome: 'release', reason }),
      ]);
      expect(results.map((one) => one.statusCode).sort()).toEqual([204, 409]);
      const { rows } = await sql.query(
        'select count(*)::int as n from dispute_decision where booking_id = $1',
        [id],
      );
      expect(rows[0].n).toBe(1);
      expect((await decide(boss, id, { outcome: 'release', reason })).statusCode).toBe(409);
    });

    it('asks for a reason and for a split that gives each side something', async () => {
      const boss = await admin();
      const { id } = await disputed();
      expect((await decide(boss, id, { outcome: 'refund', reason: 'porque sí' })).statusCode).toBe(
        422,
      );
      for (const refundCents of [undefined, 950, 5000]) {
        const result = await decide(boss, id, {
          outcome: 'split',
          reason,
          ...(refundCents && { refundCents }),
        });
        expect(result.statusCode, String(refundCents)).toBe(422);
      }
      expect((await moneyOf(id)).status).toBe('held');
      expect((await decide(boss, 'no-existe', { outcome: 'refund', reason })).statusCode).toBe(404);
    });

    it('does not let someone who took part in the booking decide it', async () => {
      const { owner, id } = await disputed();
      await sql.query('insert into admin (user_id) values ($1)', [owner.id]);
      const result = await decide(owner, id, { outcome: 'refund', reason });
      expect(result.statusCode).toBe(409);
      expect(result.json().detail).toBe('CONFLICT_OF_INTEREST');
      expect((await moneyOf(id)).status).toBe('held');
    });

    it('lets whoever lost ask once for another person to look again, and that is final', async () => {
      const boss = await admin();
      const second = await admin();
      const { owner, sitter, id } = await disputed();
      await decide(boss, id, { outcome: 'release', reason });
      // The sitter got everything it could: nothing to review. A stranger sees nothing.
      expect((await seen(sitter, id)).canRequestReview).toBe(false);
      expect((await askReview(sitter, id)).statusCode).toBe(409);
      expect((await seen(owner, id)).canRequestReview).toBe(true);
      inbox.length = 0;
      expect((await askReview(owner, id)).statusCode).toBe(204);
      await vi.waitFor(() =>
        expect(mailsTo(sitter).at(-1)?.subject).toContain('Ana ha pedido revisar la decisión'),
      );
      // Once only, and while it waits nothing is applied.
      expect((await askReview(owner, id)).statusCode).toBe(409);
      expect((await seen(owner, id)).dispute.status).toBe('review');
      await afterTheReview();
      expect(await moneyOf(id)).toMatchObject({ status: 'held' });
      // It is back in the queue for the others, marked as a review.
      const queued = (await second.call('GET', '/admin/disputes'))
        .json()
        .disputes.find((one: { bookingId: string }) => one.bookingId === id);
      expect(queued).toMatchObject({ review: true });
      // The one who decided first may not decide it again; another one decides, and it is final.
      const again = await decide(boss, id, { outcome: 'refund', reason });
      expect(again.statusCode).toBe(409);
      expect(again.json().detail).toBe('SAME_REVIEWER');
      inbox.length = 0;
      expect((await decide(second, id, { outcome: 'refund', reason })).statusCode).toBe(204);
      expect(await moneyOf(id)).toMatchObject({ status: 'refunded', refund_cents: 950 });
      // The review moved the money, so it is the decision its entry names.
      expect(await ledgerOf(id)).toEqual([
        heldEntry,
        { kind: 'refund', amountCents: 950, cause: 'dispute', round: 2 },
      ]);
      await vi.waitFor(() => expect(mailsTo(sitter).at(-1)?.text).toContain('definitiva'));
      const done = await seen(owner, id);
      expect(done.dispute.status).toBe('resolved');
      expect(done.decision).toMatchObject({ round: 2, outcome: 'refund' });
      expect(done.canRequestReview).toBe(false);
      const file = (await second.call('GET', `/admin/disputes/${id}`)).json();
      expect(file.decisions.map((one: { round: number }) => one.round)).toEqual([1, 2]);
      expect(file.decisions.map((one: { byMe: boolean }) => one.byMe)).toEqual([false, true]);
      // Nothing more can be decided, by anybody.
      expect((await decide(second, id, { outcome: 'release', reason })).statusCode).toBe(409);
      await afterTheReview();
      expect(await moneyOf(id)).toMatchObject({ status: 'refunded', refund_cents: 950 });
      expect(await ledgerOf(id)).toHaveLength(2);
    });

    it('is asked for once even when both sides ask at the same time', async () => {
      const boss = await admin();
      const { owner, sitter, id } = await disputed();
      await decide(boss, id, { outcome: 'split', refundCents: 400, reason });
      const asked = await Promise.all([askReview(owner, id), askReview(sitter, id)]);
      expect(asked.map((one) => one.statusCode).sort()).toEqual([204, 409]);
    });

    it('gives no review to a decision that is already applied, and none to strangers', async () => {
      const boss = await admin();
      const { owner, id } = await disputed();
      await decide(boss, id, { outcome: 'release', reason });
      const stranger = await person('Luis');
      expect((await askReview(stranger, id)).statusCode).toBe(404);
      await afterTheReview();
      expect((await askReview(owner, id)).statusCode).toBe(409);
      expect((await askReview(owner, 'no-existe')).statusCode).toBe(404);
    });

    it('does not let an account go while money of its bookings is held, with a dispute or without', async () => {
      const boss = await admin();
      const { owner, id } = await disputed();
      const refused = await owner.call('DELETE', '/me');
      expect(refused.statusCode).toBe(409);
      expect(refused.json().detail).toBe('MONEY_HELD');
      // Even decided: the money is held until the days to review are over.
      await decide(boss, id, { outcome: 'split', refundCents: 400, reason });
      expect((await owner.call('DELETE', '/me')).statusCode).toBe(409);
      expect(await moneyOf(id)).toMatchObject({ status: 'held' });
      expect((await sql.query('select 1 from dispute where booking_id = $1', [id])).rowCount).toBe(
        1,
      );
      await afterTheReview();
      expect((await owner.call('DELETE', '/me')).statusCode).toBe(204);
    });

    it('keeps what the law requires of a deleted account, without the person, and deletes the rest', async () => {
      const boss = await admin();
      const { owner, sitter, id } = await disputed();
      // Each side shows a picture; the files are private and live under their own prefix.
      for (const [side, key] of [
        ['owner', `evidence/${id}/mia.webp`],
        ['sitter', `evidence/${id}/suya.webp`],
      ]) {
        await sql.query(
          'insert into dispute_photo (id, booking_id, side, key) values ($1, $2, $3, $4)',
          [crypto.randomUUID(), id, side, key],
        );
      }
      await decide(boss, id, { outcome: 'split', refundCents: 400, reason });
      await afterTheReview();

      // A request nobody answered yet is somebody else's wait: it has to be dealt with first.
      const waiting = await booked();
      const pending = await waiting.owner.call('DELETE', '/me');
      expect(pending.statusCode).toBe(409);
      expect(pending.json().detail).toBe('OPEN_BOOKING');

      // One that never moved money has nothing the law asks to keep.
      const declined = await booked();
      await declined.sitter.call('PUT', `/me/bookings/${declined.id}/status`, {
        status: 'declined',
      });
      await declined.owner.call('POST', '/me/pets', {
        name: 'Luna',
        species: 'cat',
        size: null,
        birthYear: null,
        notes: null,
      });

      expect((await owner.call('DELETE', '/me')).statusCode).toBe(204);

      // The money, the dates and the decision stay; the person does not.
      const { rows } = await sql.query(
        `select b.owner_id, b.sitter_id, b.pets, b.message, u.name, u.email, u.deleted_at
           from booking b join "user" u on u.id = b.owner_id where b.id = $1`,
        [id],
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ name: 'Cuenta eliminada', pets: [], message: null });
      expect(rows[0].owner_id).not.toBe(owner.id);
      expect(rows[0].sitter_id).toBe(sitter.id);
      expect(rows[0].email).toMatch(/@deleted\.invalid$/);
      expect(rows[0].deleted_at).not.toBeNull();
      expect(await moneyOf(id)).toMatchObject({ status: 'partly_refunded' });
      expect(
        (await sql.query('select 1 from dispute_decision where booking_id = $1', [id])).rowCount,
      ).toBe(1);
      // What they wrote goes (their own words and their pictures); the other side's stays.
      expect(
        (await sql.query('select description, response from dispute where booking_id = $1', [id]))
          .rows[0],
      ).toEqual({
        description: '',
        response: 'Yo estuve allí a la hora acordada.',
      });
      expect(
        (await sql.query('select side from dispute_photo where booking_id = $1', [id])).rows,
      ).toEqual([{ side: 'sitter' }]);
      expect(
        (await sql.query('select 1 from chat_message where booking_id = $1', [id])).rowCount,
      ).toBe(0);
      // Nothing of theirs is left anywhere else.
      for (const table of ['pet', 'profile', 'session', 'account']) {
        expect(
          (await sql.query(`select 1 from ${table} where user_id = $1`, [owner.id])).rowCount,
          table,
        ).toBe(0);
      }
      expect(
        (
          await sql.query('select 1 from "user" where id = $1 or email = $2', [
            owner.id,
            owner.email,
          ])
        ).rowCount,
      ).toBe(0);

      // The other person still has the booking, with the name of a deleted account.
      const history = (await sitter.call('GET', '/me/bookings')).json();
      const kept = history.bookings.find((one: { id: string }) => one.id === id);
      expect(kept.other.firstName).toBe('Cuenta eliminada');
      expect(kept.other.city).toBe('');
      // The administrators too, who can still read the case.
      const file = (await boss.call('GET', `/admin/disputes/${id}`)).json();
      expect(file.booking.ownerName).toBe('Cuenta eliminada');

      // The e-mail is free again and the same person can start over, with nothing of before.
      const again = await app.inject({
        method: 'POST',
        url: '/v1/auth/sign-up/email',
        headers: { origin: WEB },
        remoteAddress: '10.99.0.1',
        payload: { email: owner.email, password, name: 'Ana', acceptTerms: true, isAdult: true },
      });
      expect(again.statusCode).toBe(200);
    });

    it('keeps the record for good: it cannot be changed or erased', async () => {
      const boss = await admin();
      const { id } = await disputed();
      await decide(boss, id, { outcome: 'refund', reason });
      await expect(
        sql.query('update dispute_decision set reason = $2 where booking_id = $1', [id, 'otra']),
      ).rejects.toThrow(/append-only/);
      await expect(
        sql.query('delete from dispute_decision where booking_id = $1', [id]),
      ).rejects.toThrow(/append-only/);
      await expect(sql.query('truncate dispute_decision')).rejects.toThrow(/append-only/);
      // Nor the booking it is about, which holds money (spec 022, FR-011).
      await expect(sql.query('delete from booking where id = $1', [id])).rejects.toThrow(
        /payment_booking_id_booking_id_fk/,
      );
      const { rows } = await sql.query(
        'select reason from dispute_decision where booking_id = $1',
        [id],
      );
      expect(rows).toHaveLength(1);
    });
  });

  it('leaves every payment balanced with its entries in the ledger (spec 022)', async () => {
    const off = (await app.get(LedgerBalances).all()).filter((one) => difference(one) !== 0);
    expect(off).toEqual([]);
  });
});
