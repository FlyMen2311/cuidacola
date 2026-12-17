import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';

// Valencia (46006), Paterna (46980, a few km away), Castellón (12001) and Madrid (28004).
const PEOPLE = [
  { name: 'Vera', code: '46006', walk: 1500, dogSizes: ['small'] },
  { name: 'Pau', code: '46980', walk: 900, dogSizes: ['large'] },
  { name: 'Carla', code: '12001', walk: 1000, dogSizes: ['large'] },
  { name: 'Marta', code: '28004', walk: 1000, dogSizes: ['large'] },
];

describe('sitter search', () => {
  let database: StartedPostgreSqlContainer;
  let app: NestFastifyApplication;
  let sql: pg.Client;

  /** Straight into the tables: how people get there is tested elsewhere. */
  async function sitter(
    id: string,
    { code = '46006', enabled = true, photo = true, walk = 1000, dogSizes = ['large'] } = {},
  ) {
    await sql.query(
      `insert into "user" (id, name, email, email_verified, terms_version, terms_accepted_at, adult_confirmed_at)
       values ($1, $1, $1 || '@example.com', true, '1', now(), now())`,
      [id],
    );
    await sql.query(
      `insert into profile (user_id, first_name, last_name, postal_code, city, phone, sitter_enabled, photo_key)
       values ($1, $1, 'secreto', $2, 'Pueblo', '+34600000000', $3, $4)`,
      [id, code, enabled, photo ? `${crypto.randomUUID()}.webp` : null],
    );
    await sql.query(
      `insert into sitter_offer (user_id, description, walk_cents, pets, dog_sizes, max_pets, weekdays)
       values ($1, $2, $3, '{dog}', $4, 1, '{1}')`,
      [id, 'x'.repeat(40), walk, dogSizes],
    );
  }

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    await runMigrations(database.getConnectionUri());
    sql = new pg.Client({ connectionString: database.getConnectionUri() });
    await sql.connect();

    vi.stubEnv('DATABASE_URL', database.getConnectionUri());
    vi.stubEnv('AUTH_SECRET', 'test-secret-that-is-at-least-32-characters');
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    configureApp(app);
    await app.init();
    await app.getHttpAdapter().getInstance().ready();

    for (const { name, ...rest } of PEOPLE) await sitter(name, rest);
    await sitter('Apagada', { enabled: false });
    await sitter('Sinfoto', { photo: false });
  });

  afterAll(async () => {
    await app?.close();
    await sql?.end();
    await database?.stop();
    vi.unstubAllEnvs();
  });

  const search = (query: string) => app.inject({ method: 'GET', url: `/v1/sitters?${query}` });

  const names = async (query: string) => {
    const response = await search(query);
    expect(response.statusCode).toBe(200);
    return response.json().sitters.map((one: { firstName: string }) => one.firstName);
  };

  it('lists the nearest first, within the distance, without signing in', async () => {
    expect(await names('postalCode=46006')).toEqual(['Vera', 'Pau']);
    expect(await names('postalCode=46006&radiusKm=5')).toEqual(['Vera']);
    // Castellón is about 65 km away and Madrid about 300.
    expect(await names('postalCode=46006&radiusKm=50')).toEqual(['Vera', 'Pau']);
    expect(await names('postalCode=12001&radiusKm=5')).toEqual(['Carla']);
  });

  it('shows nothing private', async () => {
    const [first] = (await search('postalCode=46006')).json().sitters;
    expect(Object.keys(first).sort()).toEqual([
      'area',
      'city',
      'distanceKm',
      'firstName',
      'home',
      'id',
      'lastInitial',
      'pets',
      'photo',
      'prices',
      'rating',
    ]);
    expect(first).toMatchObject({ lastInitial: 'S', distanceKm: 0 });
  });

  it('lists for the sitemap who has a public page, and nothing else about them', async () => {
    const response = await app.inject({ method: 'GET', url: '/v1/sitemap' });
    expect(response.statusCode).toBe(200);
    const { sitters } = response.json();
    const ids = sitters.map((one: { id: string }) => one.id);
    // Whoever turned the mode off has no page; a missing photo only keeps them out of the search.
    expect(ids).toEqual(expect.arrayContaining(['Vera', 'Pau', 'Carla', 'Marta', 'Sinfoto']));
    expect(ids).not.toContain('Apagada');
    for (const one of sitters) {
      expect(Object.keys(one).sort()).toEqual(['id', 'updatedAt']);
      expect(Number.isNaN(Date.parse(one.updatedAt))).toBe(false);
    }
  });

  describe('searching around a point on the map', () => {
    // The middle of Valencia, a long way from Madrid.
    it('finds who is near the point, without a postal code', async () => {
      expect(await names('lat=39.47&lng=-0.376&radiusKm=10')).toEqual(['Vera', 'Pau']);
      expect(await names('lat=39.47&lng=-0.376&radiusKm=5')).toEqual(['Vera']);
      // The same place in Castellón or in Madrid finds somebody else.
      expect(await names('lat=40.21&lng=0.03&radiusKm=5')).toEqual(['Carla']);
      expect(await names('lat=40.4&lng=-3.7&radiusKm=5')).toEqual(['Marta']);
    });

    it('wants a postal code or a whole point, never both or half of one', async () => {
      for (const query of [
        '',
        'lat=39.47',
        'lng=-0.376',
        'postalCode=46006&lat=39.47&lng=-0.376',
        // Outside Spain.
        'lat=48.85&lng=2.35',
        'lat=abc&lng=-0.376',
      ]) {
        expect((await search(query)).statusCode, query).toBe(422);
      }
    });

    it('rounds the point, so that nearby points give the same answer', async () => {
      const at = async (lat: number, lng: number) =>
        (await search(`lat=${lat}&lng=${lng}&radiusKm=5`)).json().sitters;
      expect(await at(39.4701, -0.3761)).toEqual(await at(39.4749, -0.379));
    });
  });

  describe('the area for the map', () => {
    const centreOf = async (code: string) => {
      const { rows } = await sql.query(
        'select ST_Y(location::geometry) as lat, ST_X(location::geometry) as lng from postal_area where code = $1',
        [code],
      );
      return { lat: Number(rows[0].lat), lng: Number(rows[0].lng) };
    };
    const metres = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
      Math.hypot(
        (a.lat - b.lat) * 111_320,
        (a.lng - b.lng) * 111_320 * Math.cos((a.lat * Math.PI) / 180),
      );

    it('is close to the sitter but never on the centre of their postal code', async () => {
      const centre = await centreOf('46006');
      const response = await search('postalCode=46006');
      const [vera] = response.json().sitters;
      expect(vera.area.radiusM).toBe(600);
      expect(metres(vera.area, centre)).toBeGreaterThan(50);
      expect(metres(vera.area, centre)).toBeLessThan(1200);
      // Neither the code nor the real coordinates travel in the response.
      const body = response.body;
      expect(body).not.toContain('46006');
      expect(body).not.toContain(String(centre.lat));
      expect(body).not.toContain(String(centre.lng));
    });

    it('is the same on every request, so repeating the search tells nothing more', async () => {
      const once = (await search('postalCode=46006')).json().sitters[0].area;
      const again = (await search('postalCode=46006&radiusKm=50')).json().sitters[0].area;
      expect(again).toEqual(once);
    });
  });

  it.each([
    ['service=walks', ['Vera', 'Pau']],
    ['service=boarding', []],
    ['service=walks&maxPriceCents=1000', ['Pau']],
    ['pet=cat', []],
    ['pet=dog&dogSize=small', ['Vera']],
  ])('filters by %s', async (filter, expected) => {
    expect(await names(`postalCode=46006&${filter}`)).toEqual(expected);
  });

  it.each([
    '',
    'postalCode=4600',
    'postalCode=99999',
    'postalCode=46006&radiusKm=1000',
    'postalCode=46006&maxPriceCents=1000',
    'postalCode=46006&otra=1',
  ])('refuses "%s"', async (query) => {
    expect((await search(query)).statusCode).toBe(422);
  });

  it('gives twenty per page, without repeating anyone', async () => {
    for (let i = 0; i < 22; i++) await sitter(`Extra${i}`, { code: '28004' });
    const first = (await search('postalCode=28004&radiusKm=5')).json();
    const second = (await search('postalCode=28004&radiusKm=5&page=2')).json();
    expect([first.sitters.length, first.hasMore]).toEqual([20, true]);
    expect([second.sitters.length, second.hasMore]).toEqual([3, false]);
    const ids = [...first.sitters, ...second.sitters].map((one) => one.id);
    expect(new Set(ids).size).toBe(23);
  });
});
