import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module.js';
import { env } from './config/env.js';
import { safeLogUrl } from './config/safe-log-url.js';
import { parseTrustProxy } from './config/trust-proxy.js';
import { configureApp } from './configure-app.js';

const config = env();
const app = await NestFactory.create<NestFastifyApplication>(
  AppModule,
  // One-time tokens (verification, reset) must stay out of the logs.
  new FastifyAdapter({
    // Fastify also takes a number of proxies, which its types do not list.
    trustProxy: parseTrustProxy(config.TRUST_PROXY) as boolean | string[],
    logger: {
      serializers: {
        req: (request: { method?: string; url?: string }) => ({
          method: request.method,
          url: safeLogUrl(request.url),
        }),
      },
    },
  }),
);
configureApp(app);
app.enableShutdownHooks();
await app.listen(config.PORT, '0.0.0.0');
