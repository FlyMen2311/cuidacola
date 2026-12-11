import { Module } from '@nestjs/common';
import { env } from '../../config/env.js';
import { DATABASE, type Database } from '../../database/database.module.js';
import { createAuth } from './adapters/auth.js';
import { SessionGuard } from './adapters/session.guard.js';
import { SmtpMailer } from './adapters/smtp-mailer.js';
import { Mailer } from './application/mailer.port.js';
import { AUTH } from './auth.token.js';

export { AUTH };

@Module({
  providers: [
    SessionGuard,
    { provide: Mailer, useClass: SmtpMailer },
    {
      provide: AUTH,
      useFactory: (db: Database, mailer: Mailer) => createAuth(env(), db, mailer),
      inject: [DATABASE, Mailer],
    },
  ],
  exports: [AUTH, SessionGuard, Mailer],
})
export class IdentityModule {}
