import { Inject, Injectable, Logger } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { env } from '../../../config/env.js';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { user } from '../../../database/schema.js';
import { Mailer } from '../../identity/application/mailer.port.js';
import { BookingNotifier } from '../application/booking-notifier.port.js';
import type { Booking, Status } from '../domain/booking.js';

const subjects: Record<Status, string> = {
  requested: 'Tienes una solicitud de reserva',
  accepted: 'Han aceptado tu reserva',
  declined: 'No han podido aceptar tu reserva',
  cancelled: 'Se ha cancelado una reserva',
};

const spoken = (date: string) => date.split('-').reverse().join('/');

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
    // Not awaited: the booking has changed whether or not the mail gets through.
    this.send(userId, booking).catch((error: Error) =>
      this.logger.error(`Mail not sent: ${error.message}`),
    );
  }

  private async send(userId: string, booking: Booking): Promise<void> {
    const [to] = await this.db.select({ email: user.email }).from(user).where(eq(user.id, userId));
    if (!to) return;
    const link = `${env().WEB_ORIGINS[0]}/bookings/${booking.id}`;
    await this.mailer.send({
      to: to.email,
      subject: `${subjects[booking.status]} · Cuidacola`,
      text: `${subjects[booking.status]} del ${spoken(booking.from)} al ${spoken(booking.to)}.\n\nMírala aquí:\n${link}`,
    });
  }
}
