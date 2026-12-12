import { Inject, Injectable, Logger } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { env } from '../../../config/env.js';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { user } from '../../../database/schema.js';
import type { Booking } from '../../bookings/domain/booking.js';
import { Mailer } from '../../identity/application/mailer.port.js';
import { DisputeNotifier } from '../application/dispute-notifier.port.js';

const madrid = (date: Date) =>
  new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);

const euros = (cents: number) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(cents / 100);

/** Madrid time, as everything else people read. */
const spokenTime = (date: Date) =>
  new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);

@Injectable()
export class MailDisputeNotifier extends DisputeNotifier {
  private readonly logger = new Logger('Mail');

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly mailer: Mailer,
  ) {
    super();
  }

  opened(userId: string, booking: Booking, respondBy: Date): void {
    this.post(
      userId,
      'Se ha abierto una disputa sobre una reserva',
      `Se ha abierto una disputa sobre una de tus reservas. El dinero queda retenido hasta que se decida. ` +
        `Puedes dar tu versión hasta el ${spokenTime(respondBy)}; si no, se decidirá con lo que haya.`,
      `/bookings/${booking.id}`,
    );
  }

  responded(userId: string, booking: Booking): void {
    this.post(
      userId,
      'La otra persona ha dado su versión de una disputa',
      'La otra persona ha respondido a la disputa que abriste. Una persona del equipo la revisará.',
      `/bookings/${booking.id}`,
    );
  }

  decided(userId: string, booking: Booking, one: Parameters<DisputeNotifier['decided']>[2]): void {
    const result =
      one.role === 'owner'
        ? one.refundCents > 0
          ? `Se te devuelven ${euros(one.refundCents)}.`
          : 'No se te devuelve dinero.'
        : one.payoutCents > 0
          ? `Recibirás ${euros(one.payoutCents)} (después de la comisión).`
          : 'No recibirás dinero por esta reserva.';
    const when =
      one.round === 1
        ? `\n\nSe aplicará el ${madrid(one.reviewUntil)}. Hasta entonces, quien no esté de acuerdo puede pedir una revisión: la hará otra persona del equipo y su decisión será definitiva.`
        : '\n\nEsta decisión es definitiva y ya se ha aplicado.';
    this.post(
      userId,
      'Se ha decidido una disputa sobre una reserva',
      `${one.round === 1 ? 'Una persona del equipo ha revisado la disputa y ha decidido.' : 'Otra persona del equipo ha vuelto a revisar la disputa y ha decidido.'} ${result}\n\nMotivo: ${one.reason}${when}`,
      `/bookings/${booking.id}`,
    );
  }

  reviewRequested(userId: string, booking: Booking): void {
    this.post(
      userId,
      'Se ha pedido revisar la decisión de una disputa',
      'La otra parte ha pedido que otra persona del equipo vuelva a mirar la decisión. El dinero sigue retenido hasta que lo decida; su decisión será definitiva.',
      `/bookings/${booking.id}`,
    );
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
