import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { addDays, today } from '../src/modules/bookings/domain/dates.js';
import { hiddenParts } from '../src/modules/profile-reports/domain/profile-report.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-muy-larga-1';

describe('a profile the team hid until it is corrected', () => {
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

  // Each test looks at who is around, so nobody may be left over from the one before.
  beforeEach(async () => {
    await sql.query('truncate "user" cascade');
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
        remoteAddress: `10.18.${n}.1`,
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

  async function sitterWith(
    name: string,
    prices: { boarding: number | null; visits: null; walks: null },
    weekdays = [1, 2, 3, 4, 5, 6, 7],
  ) {
    const sitter = await person(name);
    await sitter.call('PUT', '/me/sitter', { enabled: true });
    await sql.query('update profile set photo_key = $1 where user_id = $2', [
      `${crypto.randomUUID()}.webp`,
      sitter.id,
    ]);
    await sitter.call('PUT', '/me/sitter-offer', {
      description: 'Tengo un patio grande y paso las tardes en casa con ellos.',
      prices,
      pets: ['dog'],
      dogSizes: ['medium'],
      maxPets: 2,
      weekdays,
    });
    return sitter;
  }
  const boarding = (cents: number | null) => ({ boarding: cents, visits: null, walks: null });

  async function ownerWithCancelledBooking() {
    const gone = await sitterWith('Vera', boarding(2000));
    const owner = await person('Ana');
    const dog = (
      await owner.call('POST', '/me/pets', {
        name: 'Toby',
        species: 'dog',
        size: 'medium',
        birthYear: null,
        notes: null,
      })
    ).json().id;
    const ask = async (sitterId: string, from = 10, to = 12) =>
      (
        await owner.call('POST', '/me/bookings', {
          sitterId,
          service: 'boarding',
          from: addDays(today(), from),
          to: addDays(today(), to),
          petIds: [dog],
          message: null,
        })
      ).json().id as string;
    const id = await ask(gone.id);
    await gone.call('PUT', `/me/bookings/${id}/status`, { status: 'accepted' });
    await gone.call('PUT', `/me/bookings/${id}/status`, { status: 'cancelled' });
    return { owner, gone, id, ask };
  }
  const substitutes = async (who: Person, id: string) =>
    who.call('GET', `/me/bookings/${id}/substitutes`);

  const DESCRIPTION = 'Tengo un patio grande y paso las tardes en casa con ellos.';
  /** What a decision of the team will write (T006). */
  const hide = (who: Person, what: { name?: string; description?: string }) =>
    sql.query(
      `insert into profile_measure (user_id, hidden_name, hidden_description, hidden_by, hidden_at, hidden_reason)
       values ($1, $2, $3, 'leo', now(), 'Enseña un teléfono.')`,
      [who.id, what.name ?? null, what.description ?? null],
    );
  const anyone = (url: string) => app.inject({ method: 'GET', url: `/v1${url}` });

  /** Each public way to a sitter, and whether this one is there. */
  async function ways(sitter: Person) {
    const listed = async (url: string) =>
      (await anyone(url)).json().sitters.some((one: { id: string }) => one.id === sitter.id);
    return {
      search: await listed('/sitters?postalCode=46006&radiusKm=10'),
      sitemap: await listed('/sitemap'),
      page: (await anyone(`/sitters/${sitter.id}`)).statusCode === 200,
      reviews: (await anyone(`/sitters/${sitter.id}/reviews`)).json().rating !== null,
    };
  }
  const all = (on: boolean) => ({
    search: on,
    sitemap: on,
    page: on,
    reviews: on,
  });

  async function reviewed(sitter: Person) {
    const author = await person('Nora');
    await sql.query(
      `insert into booking (id, owner_id, sitter_id, status, service, from_date, to_date, pets, unit_cents, total_cents)
       values ($1, $2, $3, 'accepted', 'boarding', current_date - 40, current_date - 38, '[]', 2000, 4000)`,
      [`b-${sitter.id}`, author.id, sitter.id],
    );
    await sql.query(
      `insert into review (id, booking_id, author_id, subject_id, direction, rating, comment, created_at)
       values ($1, $1, $2, $3, 'owner_to_sitter', 4, 'Muy bien', now() - interval '30 days')`,
      [`b-${sitter.id}`, author.id, sitter.id],
    );
  }

  it('is out of every public way, for its name or for its presentation', async () => {
    const vera = await sitterWith('Vera', boarding(2000));
    const dora = await sitterWith('Dora', boarding(2000));
    const cris = await sitterWith('Cris', boarding(2000));
    for (const one of [vera, dora, cris]) await reviewed(one);
    await hide(vera, { name: 'Vera S' });
    await hide(dora, { description: DESCRIPTION });
    expect(await ways(vera)).toEqual(all(false));
    expect(await ways(dora)).toEqual(all(false));
    expect(await ways(cris)).toEqual(all(true));
  });

  it('takes the photos of the home out of the search with the sitter (spec 020)', async () => {
    const [vera, dora, cris, nora] = [
      await sitterWith('Vera', boarding(2000)),
      await sitterWith('Dora', boarding(2000)),
      await sitterWith('Cris', boarding(2000)),
      await sitterWith('Nora', boarding(2000)),
    ];
    for (const { id } of [vera, dora, cris, nora]) {
      await sql.query(
        `insert into gallery_photo (id, user_id, position, photo_key, width, height)
         values ($1 || '-0', $1, 0, $1 || '-casa.webp', 1200, 800)`,
        [id],
      );
    }
    // The whole answer as text: nothing of who is out may be left in any corner of it.
    const homes = async () => {
      const { body } = await anyone('/sitters?postalCode=46006&radiusKm=10');
      // Nor what is never public of who is in.
      for (const secret of ['Secreto', '46006']) expect(body).not.toContain(secret);
      return [vera, dora, cris, nora].map(({ id }) => body.includes(`${id}-casa`));
    };
    expect(await homes()).toEqual([true, true, true, true]);

    await hide(vera, { description: DESCRIPTION });
    await sql.query(
      `insert into suspension (id, user_id, report_id, reason) values ('s', $1, 'r', 'Estafa')`,
      [dora.id],
    );
    await cris.call('PUT', '/me/sitter', { enabled: false });
    expect(await homes()).toEqual([false, false, false, true]);
  });

  it('is back by itself, with its reviews, when what was wrong is corrected', async () => {
    const vera = await sitterWith('Vera', boarding(2000));
    await reviewed(vera);
    await hide(vera, { description: DESCRIPTION });
    const offer = (await vera.call('GET', '/me/sitter-offer')).json().offer;
    const write = (description: string) =>
      vera.call('PUT', '/me/sitter-offer', { ...offer, description });

    // Other changes, or the same words in capitals, correct nothing.
    expect((await write(` ${DESCRIPTION.toUpperCase()}`)).statusCode).toBe(200);
    expect(await ways(vera)).toEqual(all(false));
    expect((await write('Paso las tardes en casa con ellos y salimos mucho.')).statusCode).toBe(
      200,
    );
    expect(await ways(vera)).toEqual(all(true));
    // Going back to the old words hides it again.
    await write(DESCRIPTION);
    expect(await ways(vera)).toEqual(all(false));
  });

  it('needs both corrected when both were wrong', async () => {
    const vera = await sitterWith('Vera', boarding(2000));
    await reviewed(vera);
    await hide(vera, { name: 'Vera S', description: DESCRIPTION });
    const rename = (firstName: string) =>
      vera.call('PUT', '/me/profile', {
        firstName,
        lastName: 'Secreto',
        postalCode: '46006',
        city: 'Valencia',
        phone: null,
      });
    expect((await rename('Verónica')).statusCode).toBe(200);
    expect((await ways(vera)).page).toBe(false);
    await sql.query(
      "update sitter_offer set description = 'Otra presentación distinta, sin teléfono.'",
    );
    expect(await ways(vera)).toEqual(all(true));
  });

  it('takes no new requests, and can still accept those it had', async () => {
    const { owner, ask } = await ownerWithCancelledBooking();
    const dora = await sitterWith('Dora', boarding(2000));
    const before = await ask(dora.id, 20, 22);
    expect(before).toBeTruthy();
    await hide(dora, { description: DESCRIPTION });

    expect(await ask(dora.id, 30, 32)).toBeUndefined();
    const accepted = await dora.call('PUT', `/me/bookings/${before}/status`, {
      status: 'accepted',
    });
    expect(accepted.statusCode).toBe(204);
    // Whoever has a booking sees it as always.
    const seen = (await owner.call('GET', `/me/bookings/${before}`)).json();
    expect(JSON.stringify(seen)).toContain('Dora');
  });

  it('is not offered to cover for another sitter', async () => {
    const { owner, id } = await ownerWithCancelledBooking();
    const dora = await sitterWith('Dora', boarding(2000));
    const offered = async () =>
      (await substitutes(owner, id))
        .json()
        .substitutes.map((one: { sitterId: string }) => one.sitterId);
    expect(await offered()).toEqual([dora.id]);
    await hide(dora, { name: 'Dora S' });
    expect(await offered()).toEqual([]);
  });

  it.each([
    ['Cuido perros.  Llámame', 'cuido perros. llámame'],
    ['ÁRBOL Ñu', 'árbolñu'],
    ['Uno dos', 'Uno\u00a0dos'],
    ['Uno dos', 'Uno\u2003\n\tdos\u202f'],
    ['Uno dos', 'Uno, dos'],
    ['Cuido perros', 'Cuido gatos'],
  ])('counts %j to %j as corrected or not just as the rules do', async (was, now) => {
    const vera = await sitterWith('Vera', boarding(2000));
    await sql.query('update sitter_offer set description = $1', [now]);
    await hide(vera, { description: was });
    const rules = hiddenParts(
      { name: null, description: was },
      { name: 'Vera S', description: now },
    );
    expect((await ways(vera)).page).toBe(rules.length === 0);
  });
});
