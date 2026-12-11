import { Module } from '@nestjs/common';
import { env } from '../../config/env.js';
import { DATABASE, type Database } from '../../database/database.module.js';
import { createAuth } from './adapters/auth.js';
import { SmtpMailer } from './adapters/smtp-mailer.js';
import { Mailer } from './application/mailer.port.js';

export const AUTH = Symbol('AUTH');

@Module({
  providers: [
    { provide: Mailer, useClass: SmtpMailer },
    {
      provide: AUTH,
      useFactory: (db: Database, mailer: Mailer) => createAuth(env(), db, mailer),
      inject: [DATABASE, Mailer],
    },
  ],
  exports: [AUTH],
})
export class IdentityModule {}
