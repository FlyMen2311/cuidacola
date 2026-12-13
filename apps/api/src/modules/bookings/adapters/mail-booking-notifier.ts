import { Inject, Injectable, Logger } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { env } from '../../../config/env.js';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { user } from '../../../database/schema.js';
import { Mailer } from '../../identity/application/mailer.port.js';
import { BookingNotifier } from '../application/booking-notifier.port.js';
import { type Booking, PAY_WINDOW_HOURS, type Status } from '../domain/booking.js';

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
    const what = subjects[booking.status];
    const dates = `del ${spoken(booking.from)} al ${spoken(booking.to)}`;
    if (booking.status === 'accepted') {
      this.post(
        userId,
        what,
        `${what} ${dates}. Para confirmarla tienes ${PAY_WINDOW_HOURS} horas para pagarla. Si no, caduca y las fechas ` +
          'vuelven a quedar libres. El cuidador no empezará hasta que figure como Confirmada.',
        `/bookings/${booking.id}`,
      );
      return;
    }
    if (booking.status === 'cancelled' && booking.cancellation?.by === 'sitter') {
      this.sitterCancelled(userId, booking, what, dates);
      return;
    }
    this.post(userId, what, `${what} ${dates}.`, `/bookings/${booking.id}`);
  }

  /**
   * The owner is told what they get back and where to see who can cover the same days (the booking lists
   * them, spec 016); the plain search stays as a second way, for other dates or another area.
   */
  private sitterCancelled(userId: string, booking: Booking, what: string, dates: string): void {
    const pet = booking.pets[0]?.species;
    const search = new URLSearchParams({ service: booking.service, ...(pet && { pet }) });
    const origin = env().WEB_ORIGINS[0];
    const body =
      `El cuidador ha cancelado la reserva ${dates}. Te devolvemos todo el dinero que hayas pagado.\n\n` +
      `Mira quién puede cubrir esas mismas fechas, con su precio:\n${origin}/bookings/${booking.id}\n\n` +
      `O busca con otras fechas u otra zona:\n${origin}/search?${search}`;
    this.post(userId, what, body, `/bookings/${booking.id}`);
  }

  payReminder(userId: string, booking: Booking): void {
    const dates = `del ${spoken(booking.from)} al ${spoken(booking.to)}`;
    this.post(
      userId,
      'Te queda medio día para pagar tu reserva',
      `Tu reserva ${dates} sigue sin pagar y caducará si no la pagas a tiempo.`,
      `/bookings/${booking.id}`,
    );
  }

  lapsed(userId: string, booking: Booking): void {
    const dates = `del ${spoken(booking.from)} al ${spoken(booking.to)}`;
    const mine = userId === booking.ownerId;
    this.post(
      userId,
      'Una reserva ha caducado sin pago',
      mine
        ? `Tu reserva ${dates} ha caducado porque no se pagó a tiempo. Puedes pedirla de nuevo.`
        : `La reserva ${dates} ha caducado porque no se pagó a tiempo. Tus fechas vuelven a estar libres.`,
      `/bookings/${booking.id}`,
    );
  }

  replied(userId: string, booking: Booking): void {
    // The answer is public in the app; the mail only says there is one.
    const what = 'Han respondido a tu valoración';
    this.post(userId, what, `${what}.`, `/bookings/${booking.id}`);
  }

  newMessage(userId: string, booking: Booking): void {
    // The text of the message stays in the app.
    const what = 'Tienes un mensaje nuevo';
    this.post(userId, what, `${what} sobre una reserva.`, `/chat?booking=${booking.id}`);
  }

  private post(userId: string, subject: string, body: string, path: string): void {
    // Not awaited: what happened has happened whether or not the mail gets through.
    this.send(userId, subject, body, path).catch((error: Error) =>
      this.logger.error(`Mail not sent: ${error.message}`),
    );
  }

  private async send(userId: string, subject: string, body: string, path: string): Promise<void> {
    const [to] = await this.db.select({ email: user.email }).from(user).where(eq(user.id, userId));
    if (!to) return;
    await this.mailer.send({
      to: to.email,
      subject: `${subject} · Cuidacola`,
      text: `${body}\n\nMíralo aquí:\n${env().WEB_ORIGINS[0]}${path}`,
    });
  }
}
