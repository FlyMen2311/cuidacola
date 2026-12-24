import { Inject, Injectable, Logger } from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
import { env } from '../../../config/env.js';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { profile, user } from '../../../database/schema.js';
import { Mailer } from '../../identity/application/mailer.port.js';
import type { About, BookingMail } from '../application/booking-mail.js';
import type { Booking } from '../domain/booking.js';

/** Writes to one side of a booking about it. */
@Injectable()
export class BookingMailer {
  private readonly logger = new Logger('Mail');

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly mailer: Mailer,
  ) {}

  post(userId: string, booking: Booking, write: (about: About) => BookingMail): void {
    // Not awaited: what happened has happened whether or not the mail gets through.
    this.send(userId, booking, write).catch((error: Error) =>
      this.logger.error(`Mail not sent: ${error.message}`),
    );
  }

  private async send(
    userId: string,
    booking: Booking,
    write: (about: About) => BookingMail,
  ): Promise<void> {
    const reader = userId === booking.ownerId ? 'owner' : 'sitter';
    const otherId = reader === 'owner' ? booking.sitterId : booking.ownerId;
    // A deleted account leaves an address that does not exist.
    const [[to], [other]] = await Promise.all([
      this.db
        .select({ email: user.email })
        .from(user)
        .where(and(eq(user.id, userId), isNull(user.deletedAt))),
      this.db.select({ name: profile.firstName }).from(profile).where(eq(profile.userId, otherId)),
    ]);
    if (!to) return;
    const origin = env().WEB_ORIGINS[0] as string;
    const { subject, body, path } = write({
      booking,
      reader,
      otherName: other?.name ?? null,
      origin,
    });
    await this.mailer.send({
      to: to.email,
      subject: `${subject} · Cuidacola`,
      text: `${body}\n\nMíralo aquí:\n${origin}${path}`,
    });
  }
}
