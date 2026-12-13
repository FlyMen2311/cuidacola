import { VersioningType } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { env } from './config/env.js';
import { ProblemDetailsFilter } from './config/problem-details.filter.js';
import { keepRawBody } from './config/raw-body.js';
import type { Auth } from './modules/identity/adapters/auth.js';
import { mountAuth } from './modules/identity/adapters/mount-auth.js';
import { AUTH } from './modules/identity/identity.module.js';
import { MAX_PHOTO_BYTES, PHOTO_TYPES } from './modules/media/domain/photo.js';

/** HTTP setup shared by the real server and the tests, so tests exercise what ships. */
export function configureApp(app: NestFastifyApplication): void {
  const config = env();
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.enableCors({
    origin: config.WEB_ORIGINS,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  });
  // Pictures arrive as the raw body, with their own size limit.
  app
    .getHttpAdapter()
    .getInstance()
    .addContentTypeParser(
      PHOTO_TYPES,
      { parseAs: 'buffer', bodyLimit: MAX_PHOTO_BYTES },
      (_request, body, done) => done(null, body),
    );
  keepRawBody(app);
  app.useGlobalFilters(new ProblemDetailsFilter());
  mountAuth(app, app.get<Auth>(AUTH), config.PUBLIC_API_URL);
}
