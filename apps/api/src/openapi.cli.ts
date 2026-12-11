// Writes the OpenAPI document to the path given. Needs no running database.
import 'reflect-metadata';
import { writeFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';
import { openApiDocument } from './openapi.js';

const target = process.argv[2];
if (!target) throw new Error('Usage: openapi.cli.js <file>');

// Placeholders: describing the API connects to nothing.
Object.assign(process.env, {
  DATABASE_URL: 'postgres://unused@localhost:1/unused',
  AUTH_SECRET: 'only-for-generating-the-openapi-document',
  PUBLIC_API_URL: 'http://localhost:3000',
  WEB_ORIGINS: 'http://localhost:8080',
  SMTP_URL: 'smtp://localhost:1',
  MAIL_FROM: 'Cuidacola <no-reply@example.com>',
  S3_ACCESS_KEY: 'unused',
  S3_SECRET_KEY: 'unused',
});
const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter(), {
  logger: ['error'],
});
configureApp(app);
await app.init();
writeFileSync(target, `${JSON.stringify(openApiDocument(app), null, 2)}\n`);
await app.close();
