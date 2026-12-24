import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { BookingNotifier } from '../src/modules/bookings/application/booking-notifier.port.js';
import { Bookings } from '../src/modules/bookings/application/bookings.js';
import { addDays, today } from '../src/modules/bookings/domain/dates.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('the time to pay', () => {
  let database: StartedPostgreSqlContainer;
  let app: NestFastifyApplication;
  let sql: pg.Client;
  let people = 0;

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    await runMigrations(database.getConnectionUri());
    sql = new pg.Client({ connectionString: database.getConnectionUri() });
    await sql.connect();
    vi.stubEnv('DATABASE_URL', database.getConnectionUri());
    vi.stubEnv('AUTH_SECRET', 'test-secret-that-is-at-least-32-characters');
    vi.stubEnv('PASSWORD_BREACH_CHECK', 'false');
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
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
        remoteAddress: `10.4.${n}.1`,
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
    return { id: rows[0].id as string, call };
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
  const accept = async (sitter: Person, id: string) =>
    sitter.call('PUT', `/me/bookings/${id}/status`, { status: 'accepted' });
  const moveTo = (id: string, daysFromToday: number) =>
    sql.query('update booking set from_date = $2, to_date = $2 where id = $1', [
      id,
      addDays(today(), daysFromToday),
    ]);

  const listed = async (who: Person, id: string) =>
    (await who.call('GET', `/me/bookings/${id}`)).json();
  const acceptedAgo = (id: string, hours: number) =>
    sql.query("update booking set accepted_at = now() - ($2 || ' hours')::interval where id = $1", [
      id,
      String(hours),
    ]);

  it('waits for the payment after accepting and is confirmed once paid', async () => {
    const { owner, sitter, id } = await booked();
    expect((await accept(sitter, id)).statusCode).toBe(204);
    const waiting = await listed(owner, id);
    expect(waiting.status).toBe('awaiting_payment');
    expect(new Date(waiting.payBy).getTime()).toBeGreaterThan(Date.now() + 23 * 3_600_000);
    // The sitter sees it too, and may still cancel.
    expect(await listed(sitter, id)).toMatchObject({ status: 'awaiting_payment' });
    expect((await pay(owner, id)).statusCode).toBe(200);
    expect(await listed(owner, id)).toMatchObject({ status: 'accepted', payBy: null });
  });

  it('lapses a day after accepting and no longer takes the payment', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await acceptedAgo(id, 25);
    expect(await listed(owner, id)).toMatchObject({ status: 'expired', payBy: null });
    expect((await pay(owner, id)).statusCode).toBe(409);
    expect(await state(owner, id)).toMatchObject({ canPay: false });
  });

  it('is never completed without being paid, and cannot be reviewed', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await moveTo(id, -5);
    expect((await listed(owner, id)).status).toBe('expired');
    const review = await owner.call('POST', `/me/bookings/${id}/review`, {
      rating: 5,
      comment: null,
    });
    expect(review.statusCode).toBe(409);
  });

  it('frees the dates of what lapsed, so someone else can be accepted', async () => {
    const sitter = await person('Vera');
    await sitter.call('PUT', '/me/sitter', { enabled: true });
    await sql.query('update profile set photo_key = $1 where user_id = $2', [
      `${crypto.randomUUID()}.webp`,
      sitter.id,
    ]);
    await sitter.call('PUT', '/me/sitter-offer', {
      description: 'Tengo un patio grande y paso las tardes en casa con ellos.',
      prices: { boarding: 3000, visits: null, walks: null },
      pets: ['dog'],
      dogSizes: ['medium'],
      maxPets: 1,
      weekdays: [1, 2, 3, 4, 5, 6, 7],
    });
    const ask = async (name: string) => {
      const owner = await person(name);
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
        service: 'boarding',
        from: addDays(today(), 10),
        to: addDays(today(), 12),
        petIds: [dog],
        message: null,
      });
      return { owner, id: asked.json().id as string };
    };
    const first = await ask('Ana');
    const second = await ask('Eva');
    expect((await accept(sitter, first.id)).statusCode).toBe(204);
    // Unpaid but still inside its day: the room is taken.
    expect((await accept(sitter, second.id)).statusCode).toBe(409);
    await acceptedAgo(first.id, 25);
    expect((await accept(sitter, second.id)).statusCode).toBe(204);
  });

  it('reminds half way and tells about the lapse, once each', async () => {
    const notifier = app.get(BookingNotifier);
    const reminder = vi.spyOn(notifier, 'payReminder').mockImplementation(() => {});
    const lapse = vi.spyOn(notifier, 'lapsed').mockImplementation(() => {});
    const bookings = app.get(Bookings);
    const { sitter, id } = await booked();
    // What other tests left lapsed is told now, so only this booking is counted.
    await accept(sitter, id);
    await acceptedAgo(id, 13);
    await bookings.sweep();
    await bookings.sweep();
    const mine = (calls: { id: string }[][] | unknown[][]) =>
      calls.filter(([, booking]) => (booking as { id: string }).id === id).length;
    expect(mine(reminder.mock.calls)).toBe(1);
    expect(mine(lapse.mock.calls)).toBe(0);
    await acceptedAgo(id, 25);
    await bookings.sweep();
    await bookings.sweep();
    // The owner and the sitter, once.
    expect(mine(lapse.mock.calls)).toBe(2);
    expect(mine(reminder.mock.calls)).toBe(1);
    vi.restoreAllMocks();
  });

  describe('a request that nobody answers (spec 045)', () => {
    const askedAgo = (id: string, hours: number) =>
      sql.query(
        "update booking set created_at = now() - ($2 || ' hours')::interval where id = $1",
        [id, String(hours)],
      );
    /** Who was told what about this booking, after sweeping twice. */
    async function told(id: string) {
      const notifier = app.get(BookingNotifier);
      const reminder = vi.spyOn(notifier, 'answerReminder').mockImplementation(() => {});
      const lapse = vi.spyOn(notifier, 'unanswered').mockImplementation(() => {});
      const unpaid = vi.spyOn(notifier, 'lapsed').mockImplementation(() => {});
      await app.get(Bookings).sweep();
      await app.get(Bookings).sweep();
      const to = (spy: { mock: { calls: [string, { id: string }][] } }) =>
        spy.mock.calls.filter(([, one]) => one.id === id).map(([who]) => who);
      const all = { reminder: to(reminder), lapse: to(lapse), unpaid: to(unpaid) };
      vi.restoreAllMocks();
      return all;
    }
    const nothing = { reminder: [], lapse: [], unpaid: [] };

    it('reminds the sitter once, after twelve hours', async () => {
      const { sitter, id } = await booked();
      await askedAgo(id, 11);
      expect(await told(id)).toEqual(nothing);
      await askedAgo(id, 13);
      expect(await told(id)).toEqual({ ...nothing, reminder: [sitter.id] });
      expect(await told(id)).toEqual(nothing);
    });

    it('still reminds the owner to pay after having reminded the sitter to answer', async () => {
      const { sitter, id } = await booked();
      await askedAgo(id, 13);
      await told(id);
      await accept(sitter, id);
      await acceptedAgo(id, 13);
      const pay = vi.spyOn(app.get(BookingNotifier), 'payReminder').mockImplementation(() => {});
      await app.get(Bookings).sweep();
      expect(pay.mock.calls.filter(([, one]) => one.id === id)).toHaveLength(1);
      vi.restoreAllMocks();
    });

    it('tells the owner once when it lapses, and says nothing of old ones', async () => {
      const { owner, id } = await booked();
      await moveTo(id, -1);
      await askedAgo(id, 48);
      expect(await told(id)).toEqual({ ...nothing, lapse: [owner.id] });
      expect(await told(id)).toEqual(nothing);

      const old = await booked();
      await moveTo(old.id, -7);
      await askedAgo(old.id, 240);
      expect(await told(old.id)).toEqual(nothing);
    });

    it('says nothing once it was answered or withdrawn', async () => {
      for (const status of ['declined', 'cancelled'] as const) {
        const { owner, sitter, id } = await booked();
        const who = status === 'declined' ? sitter : owner;
        const done = await who.call('PUT', `/me/bookings/${id}/status`, { status });
        expect(done.statusCode).toBe(204);
        await askedAgo(id, 13);
        expect(await told(id)).toEqual(nothing);
        await moveTo(id, -1);
        expect(await told(id)).toEqual(nothing);
      }
    });
  });

  describe('when the care is over (spec 046)', () => {
    // In Madrid, in winter and in summer: six or seven, and one or two in the afternoon.
    const early = () => new Date(`${today()}T05:00:00Z`);
    const later = () => new Date(`${today()}T12:00:00Z`);
    /** Paid, and its last day was that many days ago. */
    async function over(days = 1) {
      const all = await booked();
      await accept(all.sitter, all.id);
      await pay(all.owner, all.id);
      await moveTo(all.id, -days);
      return all;
    }
    /** Who was invited about this booking, after sweeping twice. */
    async function invited(id: string, now = later()) {
      const spy = vi.spyOn(app.get(BookingNotifier), 'careOver').mockImplementation(() => {});
      await app.get(Bookings).sweep(now);
      await app.get(Bookings).sweep(now);
      const who = spy.mock.calls.filter(([, one]) => one.id === id).map(([to]) => to);
      spy.mockRestore();
      return who.sort();
    }

    it('invites both sides to review, once, the next morning', async () => {
      const { owner, sitter, id } = await over();
      expect(await invited(id, early())).toEqual([]);
      expect(await invited(id)).toEqual([owner.id, sitter.id].sort());
      expect(await invited(id)).toEqual([]);
    });

    it('leaves out whoever has reviewed already', async () => {
      const { owner, sitter, id } = await over();
      const review = { rating: 5, comment: null };
      expect(
        (await owner.call('POST', `/me/bookings/${id}/review`, review)).statusCode,
      ).toBeLessThan(300);
      expect(await invited(id)).toEqual([sitter.id]);
    });

    it('invites nobody to what was not paid, is disputed, is not over or was over days ago', async () => {
      const unpaid = await booked();
      await accept(unpaid.sitter, unpaid.id);
      await moveTo(unpaid.id, -1);
      expect(await invited(unpaid.id)).toEqual([]);

      const disputed = await over();
      const opened = await disputed.owner.call('POST', `/me/bookings/${disputed.id}/dispute`, {
        reason: 'no_show',
        description: 'No se presentó a la hora y no contestó a los mensajes.',
      });
      expect(opened.statusCode).toBeLessThan(300);
      expect(await invited(disputed.id)).toEqual([]);

      expect(await invited((await over(0)).id)).toEqual([]);
      expect(await invited((await over(2)).id)).toEqual([]);
    });
  });
});
