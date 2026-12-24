import { Inject, Injectable, Logger } from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
import { env } from '../../../config/env.js';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { profile, user } from '../../../database/schema.js';
import { Mailer } from '../../identity/application/mailer.port.js';
import { bookingMails } from '../application/booking-mails.js';
import { BookingNotifier } from '../application/booking-notifier.port.js';
import type { Booking } from '../domain/booking.js';

@Injectable()
export class MailBookingNotifier extends BookingNotifier {
  private readonly logger = new Logger('Mail');

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly mailer: Mailer,
  ) {
    super();
  }

  notify(userId: string, booking: Booking): void {
    this.post(userId, booking, booking.status);
  }

  answerReminder(userId: string, booking: Booking): void {
    this.post(userId, booking, 'answerReminder');
  }

  unanswered(userId: string, booking: Booking): void {
    this.post(userId, booking, 'unanswered');
  }

  confirmed(userId: string, booking: Booking): void {
    this.post(userId, booking, 'confirmed');
  }

  payReminder(userId: string, booking: Booking): void {
    this.post(userId, booking, 'payReminder');
  }

  lapsed(userId: string, booking: Booking): void {
    this.post(userId, booking, 'lapsed');
  }

  careOver(userId: string, booking: Booking): void {
    this.post(userId, booking, 'careOver');
  }

  paidOut(userId: string, booking: Booking, paidOutCents: number): void {
    this.post(userId, booking, 'paidOut', paidOutCents);
  }

  replied(userId: string, booking: Booking): void {
    this.post(userId, booking, 'replied');
  }

  newMessage(userId: string, booking: Booking): void {
    this.post(userId, booking, 'newMessage');
  }

  private post(
    userId: string,
    booking: Booking,
    which: keyof typeof bookingMails,
    paidOutCents?: number,
  ): void {
    // Not awaited: what happened has happened whether or not the mail gets through.
    this.send(userId, booking, which, paidOutCents).catch((error: Error) =>
      this.logger.error(`Mail not sent: ${error.message}`),
    );
  }

  private async send(
    userId: string,
    booking: Booking,
    which: keyof typeof bookingMails,
    paidOutCents?: number,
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
    const { subject, body, path } = bookingMails[which]({
      booking,
      reader,
      otherName: other?.name ?? null,
      origin,
      paidOutCents,
    });
    await this.mailer.send({
      to: to.email,
      subject: `${subject} · Cuidacola`,
      text: `${body}\n\nMíralo aquí:\n${origin}${path}`,
    });
  }
}
