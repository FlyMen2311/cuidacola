import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { runMigrations } from '../src/database/migrate.js';
import { type Mail, Mailer } from '../src/modules/identity/application/mailer.port.js';

const WEB = 'http://localhost:8080';
const password = 'una-clave-larga-y-rara-42';
const offer = {
  description: 'Tengo un patio grande y paso las tardes en casa con los animales.',
  prices: { boarding: 1800, visits: null, walks: 900 },
  pets: ['dog'],
  dogSizes: ['small', 'medium'],
  maxPets: 2,
  weekdays: [1, 2, 6],
};

describe('sitter offer', () => {
  let database: StartedPostgreSqlContainer;
  let app: NestFastifyApplication;
  const inbox: Mail[] = [];
  let address = 0;

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    await runMigrations(database.getConnectionUri());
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
    await database?.stop();
    vi.unstubAllEnvs();
  });

  const post = (path: string, payload: object) =>
    app.inject({
      method: 'POST',
      url: `/v1/auth${path}`,
      headers: { origin: WEB },
      remoteAddress: `10.0.2.${++address}`,
      payload,
    });

  const call = (method: 'GET' | 'PUT', url: string, cookie = '', payload?: object) =>
    app.inject({ method, url: `/v1${url}`, headers: { cookie }, ...(payload && { payload }) });

  /** A confirmed account with a profile; its session and id. */
  const person = async (email: string) => {
    await post('/sign-up/email', {
      email,
      password,
      name: 'Ana',
      isAdult: true,
      acceptTerms: true,
    });
    const link = new URL(
      inbox
        .filter((mail) => mail.to === email)
        .at(-1)
        ?.text.match(/https?:\/\/\S+/)?.[0] ?? '',
    );
    await app.inject({ url: link.pathname + link.search });
    const login = await post('/sign-in/email', { email, password });
    const cookie = login.cookies.map(({ name, value }) => `${name}=${value}`).join('; ');
    await call('PUT', '/me/profile', cookie, {
      firstName: 'Ana',
      lastName: 'García',
      postalCode: '46006',
      city: 'Valencia',
      phone: '612345678',
    });
    return { cookie, id: login.json().user.id as string };
  };

  const sitter = async (email: string) => {
    const someone = await person(email);
    await call('PUT', '/me/sitter', someone.cookie, { enabled: true });
    return someone;
  };

  it('is only for people with sitter mode on', async () => {
    const { cookie } = await person('sinmodo@example.com');
    expect((await call('PUT', '/me/sitter-offer', cookie, offer)).statusCode).toBe(409);
    expect((await call('PUT', '/me/sitter-offer', '', offer)).statusCode).toBe(401);
  });

  it('saves and gives back what is offered', async () => {
    const { cookie } = await sitter('oferta@example.com');
    expect((await call('GET', '/me/sitter-offer', cookie)).json()).toEqual({ offer: null });
    expect((await call('PUT', '/me/sitter-offer', cookie, offer)).statusCode).toBe(200);
    expect((await call('GET', '/me/sitter-offer', cookie)).json()).toEqual({ offer });
    const dearer = { ...offer, prices: { boarding: 2000, visits: 1000, walks: null } };
    await call('PUT', '/me/sitter-offer', cookie, dearer);
    expect((await call('GET', '/me/sitter-offer', cookie)).json()).toEqual({ offer: dearer });
  });

  it.each([
    ['a short description', { description: 'Hola' }],
    ['no service', { prices: { boarding: null, visits: null, walks: null } }],
    ['a price under one euro', { prices: { boarding: 50, visits: null, walks: null } }],
    ['dogs without sizes', { dogSizes: [] }],
    ['no pets', { pets: [] }],
    ['no days', { weekdays: [] }],
    ['a made-up field', { verified: true }],
  ])('refuses %s', async (_, wrong) => {
    const { cookie } = await sitter(`mal-${++address}@example.com`);
    const response = await call('PUT', '/me/sitter-offer', cookie, { ...offer, ...wrong });
    expect(response.statusCode).toBe(422);
  });

  it('shows others the offer without anything private, only while the mode is on', async () => {
    const { cookie, id } = await sitter('publica@example.com');
    expect((await call('GET', `/sitters/${id}`)).statusCode).toBe(404);
    await call('PUT', '/me/sitter-offer', cookie, offer);

    const shown = await call('GET', `/sitters/${id}`);
    expect(shown.json()).toEqual({
      ...offer,
      id,
      firstName: 'Ana',
      lastInitial: 'G',
      city: 'Valencia',
      photo: null,
      rating: null,
      cancellations: { cancelled: 0, accepted: 0 },
      gallery: [],
    });
    expect(shown.body).not.toMatch(/publica@|612345678|46006|García/);

    await call('PUT', '/me/sitter', cookie, { enabled: false });
    expect((await call('GET', `/sitters/${id}`)).statusCode).toBe(404);
    expect((await call('GET', '/me/sitter-offer', cookie)).json()).toEqual({ offer });
  });

  it('is part of my data and goes with the account', async () => {
    const { cookie, id } = await sitter('adios@example.com');
    await call('PUT', '/me/sitter-offer', cookie, offer);
    expect((await call('GET', '/me/export', cookie)).json().sitterOffer).toEqual(offer);
    const gone = await app.inject({ method: 'DELETE', url: '/v1/me', headers: { cookie } });
    expect(gone.statusCode).toBe(204);
    expect((await call('GET', `/sitters/${id}`)).statusCode).toBe(404);
  });
});
