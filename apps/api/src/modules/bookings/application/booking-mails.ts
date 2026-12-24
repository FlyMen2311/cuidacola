import { CLAIM_DAYS, split } from '../../payments/domain/payment.js';
import { REVIEW_WINDOW_DAYS } from '../../reviews/domain/review.js';
import { type Booking, payDeadline, type Role } from '../domain/booking.js';
import { addDays } from '../domain/dates.js';

/** A booking, told to one side of it. */
export interface About {
  booking: Booking;
  reader: Role;
  /** Only the first name, as in the app. Missing when their account is gone. */
  otherName: string | null;
  /** Where the web is. */
  origin: string;
  /** What was sent to the sitter, when that is what the mail is about. */
  paidOutCents?: number;
}

export interface BookingMail {
  subject: string;
  body: string;
  /** Where to see it. */
  path: string;
}

const SERVICES: Record<Booking['service'], string> = {
  boarding: 'Alojamiento',
  visits: 'Visitas',
  walks: 'Paseos',
};

const dayFormat = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
const spokenDay = (date: string) => dayFormat.format(new Date(`${date}T12:00:00Z`));

const inMadrid = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-ES', { ...options, timeZone: 'Europe/Madrid' });
const momentDay = inMadrid({ day: 'numeric', month: 'long' });
const momentHour = inMadrid({ hour: '2-digit', minute: '2-digit' });
const spokenMoment = (at: Date) => `${momentDay.format(at)} a las ${momentHour.format(at)}`;

const money = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
/** With a plain space: mails are plain text. */
const euros = (cents: number) => money.format(cents / 100).replace(/\s/g, ' ');

/** «el cuidador» or «el dueño», for whoever has no account any more. */
const someone = ({ reader }: About) => (reader === 'owner' ? 'el cuidador' : 'el dueño');
const nameFirst = (about: About) => about.otherName ?? someone(about).replace('el ', 'El ');
const nameWithin = (about: About) => about.otherName ?? someone(about);

const toThem = (about: About) =>
  about.otherName ? `a ${about.otherName}` : someone(about).replace('el ', 'al ');

/** «Paseos con Nora, lunes, 28 de diciembre.»: every mail starts by saying which booking it is. */
function which(about: About): string {
  const { service, from, to } = about.booking;
  const days = from === to ? spokenDay(from) : `del ${spokenDay(from)} al ${spokenDay(to)}`;
  return `${SERVICES[service]} con ${nameWithin(about)}, ${days}.`;
}

const mail = (about: About, subject: string, text: string, path?: string): BookingMail => ({
  subject,
  body: `${which(about)}\n\n${text}`,
  path: path ?? `/bookings/${about.booking.id}`,
});

/** The search for the same service and kind of pet, for other dates or another person. */
function searchFor({ booking, origin }: About): string {
  const pet = booking.pets[0]?.species;
  return `${origin}/search?${new URLSearchParams({ service: booking.service, ...(pet && { pet }) })}`;
}

const payout = ({ booking }: About) => euros(split(booking.totalCents).payoutCents);

/** What the sitter needs to answer a request. */
const toDecide = (about: About) =>
  `Recibirás ${payout(about)}, ya sin la comisión. ` +
  `Puedes responder hasta el ${spokenDay(about.booking.from)}.`;

/**
 * The mails of a booking (spec 044). Of the other person, only the first name; what people write (messages,
 * notes about a pet, reviews) stays in the app.
 */
export const bookingMails = {
  requested: (about: About) =>
    mail(about, `${nameFirst(about)} te pide una reserva`, toDecide(about)),

  answerReminder: (about: About) =>
    mail(about, `${nameFirst(about)} sigue esperando tu respuesta`, toDecide(about)),

  unanswered: (about: About) =>
    mail(
      about,
      'Tu solicitud ha caducado sin respuesta',
      `${nameFirst(about)} no respondió a tiempo. No se te ha cobrado nada.\n\n` +
        `Busca a otra persona:\n${searchFor(about)}`,
    ),

  accepted: (about: About) => {
    const deadline = payDeadline(about.booking);
    const until = deadline ? ` antes del ${spokenMoment(deadline)}` : '';
    return mail(
      about,
      `${nameFirst(about)} ha aceptado tu reserva`,
      `Para confirmarla, paga ${euros(about.booking.totalCents)}${until}. Si no, caduca y las fechas vuelven a ` +
        'quedar libres. El cuidador no empezará hasta que figure como Confirmada.',
    );
  },

  declined: (about: About) =>
    mail(about, `${nameFirst(about)} no ha podido aceptar tu reserva`, 'No se te ha cobrado nada.'),

  /**
   * An owner whose sitter cancels is told what they get back and where to see who can cover the same days
   * (the booking lists them, spec 016); the plain search stays as a second way, for other dates or another area.
   */
  cancelled: (about: About) => {
    const { booking, origin } = about;
    const subject = `${nameFirst(about)} ha cancelado la reserva`;
    if (booking.cancellation?.by !== 'sitter') {
      return mail(about, subject, 'Tus fechas vuelven a estar libres.');
    }
    return mail(
      about,
      subject,
      'Te devolvemos todo el dinero que hayas pagado.\n\n' +
        `Mira quién puede cubrir esas mismas fechas, con su precio:\n${origin}/bookings/${booking.id}\n\n` +
        `O busca con otras fechas u otra zona:\n${searchFor(about)}`,
    );
  },

  confirmed: (about: About) =>
    mail(
      about,
      `Reserva confirmada: ${nameWithin(about)} ya ha pagado`,
      `Recibirás ${payout(about)}, ya sin la comisión, ${CLAIM_DAYS} días después de terminar el cuidado.`,
    ),

  careOver: (about: About) => {
    const { to } = about.booking;
    const review =
      `El cuidado ha terminado. Puedes valorar ${toThem(about)} ` +
      `hasta el ${spokenDay(addDays(to, REVIEW_WINDOW_DAYS))}.`;
    const help =
      about.reader === 'owner'
        ? `\n\nSi algo fue mal, pide ayuda desde la reserva hasta el ${spokenDay(addDays(to, CLAIM_DAYS))}.`
        : '';
    return mail(about, `¿Qué tal con ${nameWithin(about)}?`, review + help);
  },

  // No day is promised: that is for the gateway and the bank.
  paidOut: (about: About) =>
    mail(
      about,
      `Te hemos enviado ${euros(about.paidOutCents ?? split(about.booking.totalCents).payoutCents)}`,
      `Es lo que te corresponde por ${about.booking.status === 'cancelled' ? 'la cancelación' : 'este cuidado'}, ` +
        'ya sin la comisión. El día en que llega depende de tu banco.',
    ),

  payReminder: (about: About) =>
    mail(
      about,
      'Te queda medio día para pagar tu reserva',
      'Sigue sin pagar y caducará si no la pagas a tiempo.',
    ),

  lapsed: (about: About) =>
    mail(
      about,
      'Una reserva ha caducado sin pago',
      about.reader === 'owner'
        ? 'Ha caducado porque no se pagó a tiempo. Puedes pedirla de nuevo.'
        : 'Ha caducado porque no se pagó a tiempo. Tus fechas vuelven a estar libres.',
    ),

  // The answer is public in the app; the mail only says there is one.
  replied: (about: About) =>
    mail(
      about,
      `${nameFirst(about)} ha respondido a tu valoración`,
      'Puedes leer su respuesta en la reserva.',
    ),

  // The text of the message stays in the app.
  newMessage: (about: About) =>
    mail(
      about,
      `Tienes un mensaje nuevo de ${nameWithin(about)}`,
      'Puedes leerlo y responder en el chat de la reserva.',
      `/chat?booking=${about.booking.id}`,
    ),
};
