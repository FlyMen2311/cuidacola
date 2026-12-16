import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { addDays, today } from '../src/modules/bookings/domain/dates.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('reviews', () => {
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
    return { id: rows[0].id as string, call };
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
  const state = async (who: Person, id: string) =>
    (await who.call('GET', `/me/bookings/${id}/review`)).json();
  const publicReviews = async (whom: Person) =>
    (await app.inject({ url: `/v1/sitters/${whom.id}/reviews` })).json();

  it('stays hidden until both sides have written, then shows to everyone', async () => {
    const [vera, ana] = [await sitter('Vera'), await person('Ana')];
    const id = await booked(ana, vera);

    expect(await state(ana, id)).toMatchObject({ canReview: true, mine: null, theirs: null });
    expect((await review(ana, id, 5, '  Un encanto  ')).statusCode).toBe(204);
    expect(await state(ana, id)).toMatchObject({
      canReview: false,
      mine: { rating: 5, comment: 'Un encanto' },
    });
    // Not seen by the sitter, nor by the public, nor in the average.
    expect(await state(vera, id)).toMatchObject({ canReview: true, theirs: null });
    expect(await publicReviews(vera)).toEqual({ rating: null, hasMore: false, reviews: [] });

    expect((await review(vera, id, 4)).statusCode).toBe(204);
    expect(await state(vera, id)).toMatchObject({ theirs: { rating: 5 } });
    expect(await state(ana, id)).toMatchObject({
      theirs: { rating: 4 },
      about: { average: 5, count: 1 },
    });
    expect(await publicReviews(vera)).toEqual({
      rating: { average: 5, count: 1 },
      hasMore: false,
      reviews: [
        {
          id: expect.any(String),
          rating: 5,
          comment: 'Un encanto',
          commentHidden: false,
          author: 'Ana S.',
          writtenAt: expect.any(String),
          reply: null,
        },
      ],
    });
  });

  it('shows once the time to write has run out', async () => {
    const [vera, ana] = [await sitter('Vera'), await person('Ana')];
    const id = await booked(ana, vera);
    await review(ana, id, 3);
    expect((await publicReviews(vera)).reviews).toHaveLength(0);
    await sql.query('update booking set from_date = $2, to_date = $2 where id = $1', [
      id,
      addDays(today(), -15),
    ]);
    expect((await publicReviews(vera)).reviews).toHaveLength(1);
    // And it is too late to write.
    expect((await review(vera, id, 5)).statusCode).toBe(409);
  });

  it('is one each, only after the care, and only for those who took part', async () => {
    const [vera, ana, eva] = [await sitter('Vera'), await person('Ana'), await person('Eva')];
    const id = await booked(ana, vera);
    expect((await review(ana, id, 5)).statusCode).toBe(204);
    expect((await review(ana, id, 1)).statusCode).toBe(409);
    expect((await review(eva, id, 1)).statusCode).toBe(404);
    expect((await eva.call('GET', `/me/bookings/${id}/review`)).statusCode).toBe(404);
    for (const wrong of [0, 6, 2.5]) expect((await review(vera, id, wrong)).statusCode).toBe(422);

    const future = (
      await ana.call('POST', '/me/bookings', {
        sitterId: vera.id,
        service: 'walks',
        from: addDays(today(), 5),
        to: addDays(today(), 5),
        petIds: [(await ana.call('GET', '/me/pets')).json().pets[0].id],
        message: null,
      })
    ).json().id;
    await sql.query("update booking set status = 'accepted' where id = $1", [future]);
    expect((await review(ana, future, 5)).statusCode).toBe(409);
  });

  it('never lets two at once through', async () => {
    const [vera, ana] = [await sitter('Vera'), await person('Ana')];
    const id = await booked(ana, vera);
    const all = await Promise.all([review(ana, id, 5), review(ana, id, 1), review(ana, id, 3)]);
    expect(all.map((one) => one.statusCode).sort()).toEqual([204, 409, 409]);
  });

  it('orders the search by rating, with few reviews counting for less', async () => {
    const [near, loved, fresh] = [
      await sitter('Cerca'),
      await sitter('Querida'),
      await sitter('Nueva'),
    ];
    // Same postal code: only the rating can tell them apart.
    for (let i = 0; i < 6; i++) {
      const owner = await person(`Dueño${i}`);
      const id = await booked(owner, loved);
      await review(owner, id, 5);
      await review(loved, id, 5);
    }
    const one = await person('Dueña');
    const lone = await booked(one, fresh);
    await review(one, lone, 5);
    await review(fresh, lone, 5);

    const names = async (sort: string) =>
      (await app.inject({ url: `/v1/sitters?postalCode=46006&sort=${sort}` }))
        .json()
        .sitters.filter((s: { firstName: string }) =>
          ['Cerca', 'Querida', 'Nueva'].includes(s.firstName),
        )
        .map((s: { firstName: string }) => s.firstName);
    expect(await names('best')).toEqual(['Querida', 'Nueva', 'Cerca']);
    expect(await names('rating')).toEqual(['Querida', 'Nueva', 'Cerca']);
    const found = (await app.inject({ url: '/v1/sitters?postalCode=46006&sort=rating' })).json()
      .sitters;
    expect(found[0]).toMatchObject({ firstName: 'Querida', rating: { average: 5, count: 6 } });
    expect(found.find((s: { firstName: string }) => s.firstName === 'Cerca').rating).toBeNull();
    expect((await app.inject({ url: `/v1/sitters/${loved.id}` })).json().rating).toEqual({
      average: 5,
      count: 6,
    });
    expect((await app.inject({ url: '/v1/sitters?postalCode=46006&sort=magic' })).statusCode).toBe(
      422,
    );
    expect(near.id).toBeTruthy();
  }, 30_000);

  it('is part of the data of both, and goes with the account', async () => {
    const [vera, ana] = [await sitter('Vera'), await person('Ana')];
    const id = await booked(ana, vera);
    await review(ana, id, 4, 'Bien');
    await review(vera, id, 5);
    const mine = (await ana.call('GET', '/me/export')).json();
    expect(mine.reviews).toHaveLength(2);
    expect(mine.reviews.filter((one: { written: boolean }) => one.written)).toHaveLength(1);
    await ana.call('DELETE', '/me');
    const left = await sql.query('select count(*) from review where booking_id = $1', [id]);
    expect(left.rows[0].count).toBe('0');
  });
});
