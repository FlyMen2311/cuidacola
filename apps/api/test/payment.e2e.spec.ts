import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { BookingNotifier } from '../src/modules/bookings/application/booking-notifier.port.js';
import { addDays, today } from '../src/modules/bookings/domain/dates.js';
import { LedgerBalances } from '../src/modules/payments/application/ledger-balances.port.js';
import { difference } from '../src/modules/payments/application/ledger-check.js';
import { Payments } from '../src/modules/payments/application/payments.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('payments', () => {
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
  /** The movements of the money of a booking, as the ledger has them (spec 022). */
  const ledger = async (id: string) =>
    (
      await sql.query(
        `select kind, amount_cents as "amountCents", cause from ledger_entry
         where booking_id = $1 order by kind`,
        [id],
      )
    ).rows;
  const moveTo = (id: string, daysFromToday: number) =>
    sql.query('update booking set from_date = $2, to_date = $2 where id = $1', [
      id,
      addDays(today(), daysFromToday),
    ]);

  it('holds the money once accepted, with the commission worked out', async () => {
    const { owner, sitter, id } = await booked();
    expect(await state(owner, id)).toMatchObject({
      simulated: true,
      status: 'unpaid',
      canPay: false,
    });
    expect((await pay(owner, id)).statusCode).toBe(409);
    await accept(sitter, id);
    expect(await state(owner, id)).toMatchObject({
      status: 'unpaid',
      canPay: true,
      amountCents: 950,
    });
    expect((await state(sitter, id)).canPay).toBe(false);
    expect((await pay(sitter, id)).statusCode).toBe(404);
    expect((await pay(owner, id)).statusCode).toBe(200);
    expect(await state(sitter, id)).toMatchObject({
      status: 'held',
      feeCents: 143,
      payoutCents: 807,
    });
    expect((await pay(owner, id)).statusCode).toBe(409);
    expect(await ledger(id)).toEqual([{ kind: 'held', amountCents: 950, cause: 'checkout' }]);
  });

  it('refuses strangers and never charges twice at once', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    const stranger = await person('Eva');
    expect((await stranger.call('GET', `/me/bookings/${id}/payment`)).statusCode).toBe(404);
    const all = await Promise.all([pay(owner, id), pay(owner, id), pay(owner, id)]);
    expect(all.map((one) => one.statusCode).sort()).toEqual([200, 409, 409]);
    const { rows } = await sql.query('select count(*) from payment where booking_id = $1', [id]);
    expect(rows[0].count).toBe('1');
    expect(await ledger(id)).toEqual([{ kind: 'held', amountCents: 950, cause: 'checkout' }]);
  });

  it('hands the money over once the care has taken place', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    await moveTo(id, 0);
    expect((await state(sitter, id)).status).toBe('held');
    // The care is over and so are the two days to complain.
    await moveTo(id, -3);
    expect(await state(sitter, id)).toMatchObject({ status: 'released', payoutCents: 807 });
    expect((await state(owner, id)).status).toBe('released');
    expect(await ledger(id)).toEqual([
      { kind: 'fee', amountCents: 143, cause: 'due' },
      { kind: 'held', amountCents: 950, cause: 'checkout' },
      { kind: 'payout', amountCents: 807, cause: 'due' },
    ]);
  });

  const cancel = (who: Person, id: string, expectedRefundCents?: number) =>
    who.call('PUT', `/me/bookings/${id}/status`, { status: 'cancelled', expectedRefundCents });
  const preview = async (who: Person, id: string) =>
    (await who.call('GET', `/me/bookings/${id}/cancellation`)).json();

  it('tells the sitter once how much was sent to them, and nothing when it all goes back', async () => {
    const spy = vi.spyOn(app.get(BookingNotifier), 'paidOut').mockImplementation(() => {});
    const told = (id: string) =>
      spy.mock.calls.filter(([, one]) => one.id === id).map(([to, , cents]) => [to, cents]);
    const paid = async () => {
      const all = await booked();
      await accept(all.sitter, all.id);
      await pay(all.owner, all.id);
      return all;
    };
    const whole = await paid();
    await state(whole.sitter, whole.id);
    expect(told(whole.id)).toEqual([]);
    await moveTo(whole.id, -3);
    await Promise.all([state(whole.sitter, whole.id), state(whole.owner, whole.id)]);
    await state(whole.sitter, whole.id);
    expect(told(whole.id)).toEqual([[whole.sitter.id, 807]]);

    const half = await paid();
    await cancel(half.owner, half.id, 475);
    await state(half.owner, half.id);
    await state(half.owner, half.id);
    expect(told(half.id)).toEqual([[half.sitter.id, 404]]);

    const back = await paid();
    await cancel(back.sitter, back.id);
    expect((await state(back.owner, back.id)).status).toBe('refunded');
    expect(told(back.id)).toEqual([]);
    spy.mockRestore();
  });

  it('gives it all back to the owner who cancels a week or more ahead', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    await moveTo(id, 10);
    expect(await preview(owner, id)).toMatchObject({
      canCancel: true,
      paid: true,
      refundCents: 950,
      keptCents: 0,
      percent: 100,
      holdsUntil: addDays(today(), 3),
    });
    expect((await cancel(owner, id, 950)).statusCode).toBe(204);
    expect(await state(owner, id)).toMatchObject({
      status: 'refunded',
      amountCents: 950,
      refundCents: 950,
      payoutCents: 0,
    });
    expect((await pay(owner, id)).statusCode).toBe(409);
    expect(await ledger(id)).toEqual([
      { kind: 'held', amountCents: 950, cause: 'checkout' },
      { kind: 'refund', amountCents: 950, cause: 'cancellation' },
    ]);
  });

  it('gives back half, and pays the sitter the rest minus the commission, three days ahead', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    expect(await preview(owner, id)).toMatchObject({
      refundCents: 475,
      keptCents: 475,
      percent: 50,
      holdsUntil: addDays(today(), 1),
    });
    expect((await cancel(owner, id, 475)).statusCode).toBe(204);
    // 475 stays: 15 % of it (71) is the commission and 404 is for the sitter. Nothing is lost.
    const seen = { status: 'partly_refunded', refundCents: 475, feeCents: 71, payoutCents: 404 };
    expect(await state(owner, id)).toMatchObject(seen);
    expect(await state(sitter, id)).toMatchObject(seen);
    expect(475 + 71 + 404).toBe(950);
    expect(await ledger(id)).toEqual([
      { kind: 'fee', amountCents: 71, cause: 'cancellation' },
      { kind: 'held', amountCents: 950, cause: 'checkout' },
      { kind: 'payout', amountCents: 404, cause: 'cancellation' },
      { kind: 'refund', amountCents: 475, cause: 'cancellation' },
    ]);
  });

  it('gives back nothing the day before, and the sitter is paid as if it had taken place', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    await moveTo(id, 1);
    expect(await preview(owner, id)).toMatchObject({ refundCents: 0, keptCents: 950, percent: 0 });
    expect((await cancel(owner, id, 0)).statusCode).toBe(204);
    expect(await state(owner, id)).toMatchObject({
      status: 'released',
      refundCents: 0,
      payoutCents: 807,
    });
    expect(await ledger(id)).toEqual([
      { kind: 'fee', amountCents: 143, cause: 'cancellation' },
      { kind: 'held', amountCents: 950, cause: 'checkout' },
      { kind: 'payout', amountCents: 807, cause: 'cancellation' },
    ]);
  });

  it('always gives it all back when the sitter cancels, even the day before', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    await moveTo(id, 1);
    expect(await preview(sitter, id)).toMatchObject({ refundCents: 950, percent: 100 });
    expect((await cancel(sitter, id)).statusCode).toBe(204);
    expect(await state(owner, id)).toMatchObject({ status: 'refunded', refundCents: 950 });
    const mine = (await owner.call('GET', '/me/bookings')).json().bookings;
    expect(mine.find((one: { id: string }) => one.id === id)).toMatchObject({
      status: 'cancelled',
      cancelledBy: 'sitter',
    });
  });

  it('does not cancel on a figure the owner did not see', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    // They saw the 100 % of a week away; the policy of today gives half.
    expect((await cancel(owner, id, 950)).statusCode).toBe(409);
    expect((await owner.call('GET', '/me/bookings')).json().bookings[0].status).toBe('accepted');
    expect(await state(owner, id)).toMatchObject({ status: 'held' });
    expect((await cancel(owner, id, 475)).statusCode).toBe(204);
  });

  it('costs nothing to cancel what was not paid yet', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    expect(await preview(owner, id)).toMatchObject({
      canCancel: true,
      paid: false,
      refundCents: 0,
    });
    expect((await cancel(owner, id)).statusCode).toBe(204);
    expect(await state(owner, id)).toMatchObject({ status: 'unpaid', refundCents: 0 });
    expect(await ledger(id)).toEqual([]);
  });

  it('keeps the share decided on the day it was cancelled', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    expect((await cancel(owner, id)).statusCode).toBe(204);
    await moveTo(id, 30);
    expect(await state(owner, id)).toMatchObject({ status: 'partly_refunded', refundCents: 475 });
  });

  it('refuses a stranger the figures of a cancellation', async () => {
    const { sitter, id } = await booked();
    await accept(sitter, id);
    const stranger = await person('Eva');
    expect((await stranger.call('GET', `/me/bookings/${id}/cancellation`)).statusCode).toBe(404);
  });

  it('settles from the timer path too, and only once', async () => {
    // Other journeys leave cancellations waiting to be settled; this one counts only its own.
    await app.get(Payments).settle();
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    // The care is over and so are the two days to complain.
    await moveTo(id, -3);
    const payments = app.get(Payments);
    expect(await payments.settle()).toBe(1);
    expect(await payments.settle()).toBe(0);
    expect(await ledger(id)).toHaveLength(3);
  });

  it('writes no entry twice when the same settlement runs again', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    await moveTo(id, -3);
    // Two copies of the API settle at once: one closes the payment, the other writes nothing.
    const payments = app.get(Payments);
    await Promise.all([payments.settle(id), payments.settle(id), state(owner, id)]);
    expect(await ledger(id)).toEqual([
      { kind: 'fee', amountCents: 143, cause: 'due' },
      { kind: 'held', amountCents: 950, cause: 'checkout' },
      { kind: 'payout', amountCents: 807, cause: 'due' },
    ]);
  });

  it('leaves every payment balanced with its entries in the ledger (spec 022)', async () => {
    const off = (await app.get(LedgerBalances).all()).filter((one) => difference(one) !== 0);
    expect(off).toEqual([]);
  });
});
