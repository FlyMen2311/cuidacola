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
import {
  type Collection,
  type GatewayNotice,
  PaymentGateway,
  PayoutNotReadyError,
} from '../src/modules/payments/application/payment-gateway.port.js';
import { Payments } from '../src/modules/payments/application/payments.js';
import { PayoutReadiness } from '../src/modules/payouts/application/payout-readiness.port.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

/** A gateway that behaves like a real one: the owner pays elsewhere and the gateway says so later. */
class FakeGateway extends PaymentGateway {
  readonly simulated = false;
  checkouts = 0;
  open = new Set<string>();
  refunds: [string, number][] = [];
  releases: [string, number][] = [];
  sitterReady = true;
  /** The next refund fails, as when the gateway cannot be reached. */
  refundFails = false;

  async collect({ bookingId, previous }: Collection) {
    if (previous && this.open.has(previous)) {
      return {
        kind: 'redirect' as const,
        reference: previous,
        url: `https://pay.example/${previous}`,
      };
    }
    const reference = `cs_${bookingId}_${++this.checkouts}`;
    this.open.add(reference);
    return { kind: 'redirect' as const, reference, url: `https://pay.example/${reference}` };
  }

  async release(reference: string, payoutCents: number) {
    if (!this.sitterReady) throw new PayoutNotReadyError();
    this.releases.push([reference, payoutCents]);
  }

  async refund(reference: string, amountCents: number) {
    if (this.refundFails) {
      this.refundFails = false;
      throw new Error('gateway unreachable');
    }
    this.refunds.push([reference, amountCents]);
  }

  notice(raw: Buffer, signature: string): GatewayNotice | null {
    if (signature !== 'signed-by-the-gateway') throw new Error('bad signature');
    return JSON.parse(raw.toString()) as GatewayNotice;
  }
}

/** Whether the sitter can be paid, set by each test; accepting a booking asks it too. */
class FakeReadiness extends PayoutReadiness {
  constructor(private readonly gateway: FakeGateway) {
    super();
  }
  async ready() {
    return this.gateway.sitterReady;
  }
}

describe('payments with a real gateway', () => {
  const gateway = new FakeGateway();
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
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PaymentGateway)
      .useValue(gateway)
      .overrideProvider(PayoutReadiness)
      .useValue(new FakeReadiness(gateway))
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

  /** The movements of the money of a booking, as the ledger has them (spec 022). */
  const ledger = async (id: string) =>
    (
      await sql.query(
        `select kind, amount_cents as "amountCents", reference, cause from ledger_entry
         where booking_id = $1 order by kind`,
        [id],
      )
    ).rows;

  const notify = (notice: GatewayNotice, signature = 'signed-by-the-gateway') =>
    app.inject({
      method: 'POST',
      url: '/v1/webhooks/stripe',
      headers: { 'stripe-signature': signature, 'content-type': 'application/json' },
      payload: notice,
    });
  const paidNotice = (bookingId: string, reference: string): GatewayNotice => ({
    kind: 'paid',
    bookingId,
    reference,
    amountCents: 950,
  });

  it('sends the owner to the payment page and holds nothing until the gateway says it was paid', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    const started = await pay(owner, id);
    expect(started.statusCode).toBe(200);
    const { url } = started.json();
    expect(url).toMatch(/^https:\/\/pay\.example\/cs_/);
    // Nothing is held, and the owner may try again: the same page comes back, not a second one.
    expect(await state(owner, id)).toMatchObject({ status: 'pending', canPay: true });
    // A payment page that is open moves no money: the ledger has nothing yet.
    expect(await ledger(id)).toEqual([]);
    const checkouts = gateway.checkouts;
    expect((await pay(owner, id)).json().url).toBe(url);
    expect(gateway.checkouts).toBe(checkouts);
    expect((await notify(paidNotice(id, 'pi_1'))).statusCode).toBe(204);
    expect(await state(owner, id)).toMatchObject({ status: 'held', canPay: false });
    expect((await pay(owner, id)).statusCode).toBe(409);
    const { rows } = await sql.query('select reference from payment where booking_id = $1', [id]);
    expect(rows[0].reference).toBe('pi_1');
    expect(await ledger(id)).toEqual([
      { kind: 'held', amountCents: 950, reference: 'pi_1', cause: 'checkout' },
    ]);
  });

  it('believes only notices that the gateway signed, and the same notice twice changes nothing', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    expect((await notify(paidNotice(id, 'pi_x'), 'forged')).statusCode).toBe(400);
    const unsigned = await app.inject({ method: 'POST', url: '/v1/webhooks/stripe', payload: {} });
    expect(unsigned.statusCode).toBe(400);
    expect((await state(owner, id)).status).toBe('pending');
    gateway.refunds = [];
    const confirmed = vi.spyOn(app.get(BookingNotifier), 'confirmed').mockImplementation(() => {});
    await notify(paidNotice(id, 'pi_2'));
    await notify(paidNotice(id, 'pi_2'));
    // The sitter hears that it is paid, once (spec 044).
    expect(confirmed.mock.calls.map(([who, booking]) => [who, booking.id])).toEqual([
      [sitter.id, id],
    ]);
    confirmed.mockRestore();
    expect((await state(owner, id)).status).toBe('held');
    expect(gateway.refunds).toEqual([]);
    expect(await ledger(id)).toEqual([
      { kind: 'held', amountCents: 950, reference: 'pi_2', cause: 'checkout' },
    ]);
  });

  it('lets the owner start again when they never paid, and gives back a second payment', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    const first = (await pay(owner, id)).json().url as string;
    const checkout = first.split('/').pop() as string;
    await notify({ kind: 'abandoned', bookingId: id, checkout });
    expect((await state(owner, id)).status).toBe('unpaid');
    // A page given up moved no money.
    expect(await ledger(id)).toEqual([]);
    gateway.open.delete(checkout);
    const second = (await pay(owner, id)).json().url as string;
    expect(second).not.toBe(first);
    await notify(paidNotice(id, 'pi_a'));
    // A page that was left open is paid too: what came second goes back, whole.
    gateway.refunds = [];
    await notify(paidNotice(id, 'pi_b'));
    expect(gateway.refunds).toEqual([['pi_b', 950]]);
    expect((await state(owner, id)).status).toBe('held');
    // The second charge came and went: the ledger says both, and why.
    const both = [
      { kind: 'held', amountCents: 950, reference: 'pi_a', cause: 'checkout' },
      { kind: 'held', amountCents: 950, reference: 'pi_b', cause: 'duplicate' },
      { kind: 'refund', amountCents: 950, reference: 'pi_b', cause: 'duplicate' },
    ];
    const sorted = async () =>
      (await ledger(id)).sort((a, b) =>
        `${a.kind}${a.reference}`.localeCompare(`${b.kind}${b.reference}`),
      );
    expect(await sorted()).toEqual(both);
    // The same notice again: the gateway does not give it back twice, and nothing more is written.
    await notify(paidNotice(id, 'pi_b'));
    expect(await sorted()).toEqual(both);
  });

  const lapseNow = (id: string) =>
    sql.query("update booking set accepted_at = now() - interval '25 hours' where id = $1", [id]);

  it('keeps a payment that arrives just after the time ran out when the dates are still free', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    await lapseNow(id);
    gateway.refunds = [];
    await notify(paidNotice(id, 'pi_late'));
    expect(await state(owner, id)).toMatchObject({ status: 'held' });
    expect((await owner.call('GET', `/me/bookings/${id}`)).json().status).toBe('accepted');
    expect(gateway.refunds).toEqual([]);
    expect(await ledger(id)).toEqual([
      { kind: 'held', amountCents: 950, reference: 'pi_late', cause: 'checkout' },
    ]);
  });

  it('gives a late payment back whole when someone else took the room meanwhile', async () => {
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
    await accept(sitter, first.id);
    await pay(first.owner, first.id);
    await lapseNow(first.id);
    // The room is free again, so the second one is accepted and pays.
    expect((await accept(sitter, second.id)).statusCode).toBe(204);
    gateway.refunds = [];
    const tooLate = () =>
      notify({ kind: 'paid', bookingId: first.id, reference: 'pi_too_late', amountCents: 9000 });
    // The gateway fails the first time: the notice is not taken, so it comes again.
    gateway.refundFails = true;
    expect((await tooLate()).statusCode).toBe(500);
    expect(gateway.refunds).toEqual([]);
    expect((await tooLate()).statusCode).toBe(204);
    expect(gateway.refunds).toEqual([['pi_too_late', 9000]]);
    // Written once, and still as a late payment even though the second notice found nothing pending.
    expect(await ledger(first.id)).toEqual([
      { kind: 'held', amountCents: 9000, reference: 'pi_too_late', cause: 'late' },
      { kind: 'refund', amountCents: 9000, reference: 'pi_too_late', cause: 'late' },
    ]);
    expect((await first.owner.call('GET', `/me/bookings/${first.id}`)).json().status).toBe(
      'expired',
    );
  });

  it('keeps the money held until the sitter can be paid, then hands it over once', async () => {
    const { owner, sitter, id } = await booked();
    await accept(sitter, id);
    await pay(owner, id);
    await notify(paidNotice(id, 'pi_c'));
    gateway.sitterReady = false;
    gateway.releases = [];
    await moveTo(id, -10);
    const payments = app.get(Payments);
    expect(await payments.settle(id)).toBe(0);
    expect(await state(sitter, id)).toMatchObject({ status: 'held', payoutBlocked: true });
    // While the sitter cannot be paid nothing moved, so the ledger has only what was held.
    expect(await ledger(id)).toHaveLength(1);
    expect((await state(owner, id)).payoutBlocked).toBe(false);
    gateway.sitterReady = true;
    expect(await payments.settle(id)).toBe(1);
    expect(await payments.settle(id)).toBe(0);
    expect(gateway.releases).toEqual([['pi_c', 807]]);
    expect(await state(sitter, id)).toMatchObject({ status: 'released', payoutBlocked: false });
    expect(await ledger(id)).toEqual([
      { kind: 'fee', amountCents: 143, reference: 'pi_c', cause: 'due' },
      { kind: 'held', amountCents: 950, reference: 'pi_c', cause: 'checkout' },
      { kind: 'payout', amountCents: 807, reference: 'pi_c', cause: 'due' },
    ]);
  });

  it('leaves every payment balanced with its entries in the ledger (spec 022)', async () => {
    const off = (await app.get(LedgerBalances).all()).filter((one) => difference(one) !== 0);
    expect(off).toEqual([]);
  });
});
