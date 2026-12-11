import { VersioningType } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { env } from './config/env.js';
import { ProblemDetailsFilter } from './config/problem-details.filter.js';
import type { Auth } from './modules/identity/adapters/auth.js';
import { mountAuth } from './modules/identity/adapters/mount-auth.js';
import { AUTH } from './modules/identity/identity.module.js';

/** HTTP setup shared by the real server and the tests, so tests exercise what ships. */
export function configureApp(app: NestFastifyApplication): void {
  const config = env();
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.enableCors({
    origin: config.WEB_ORIGINS,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  });
  app.useGlobalFilters(new ProblemDetailsFilter());
  mountAuth(app, app.get<Auth>(AUTH), config.PUBLIC_API_URL);
}
