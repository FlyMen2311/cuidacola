import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { DatabaseProbe } from '../src/modules/health/application/database-probe.port.js';

describe('GET /v1/health', () => {
  let app: NestFastifyApplication;
  let databaseUp = true;

  beforeAll(async () => {
    vi.stubEnv('DATABASE_URL', 'postgres://unused:unused@127.0.0.1:1/unused');
    vi.stubEnv('AUTH_SECRET', 'test-secret-that-is-at-least-32-characters');
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DatabaseProbe)
      .useValue({ isUp: async () => databaseUp })
      .compile();
    app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    configureApp(app);
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
    vi.unstubAllEnvs();
  });

  it('answers 200 with the database up', async () => {
    databaseUp = true;
    const response = await app.inject({ method: 'GET', url: '/v1/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok', database: 'up' });
  });

  it('answers 503 with the database down', async () => {
    databaseUp = false;
    const response = await app.inject({ method: 'GET', url: '/v1/health' });
    expect(response.statusCode).toBe(503);
  });
});
