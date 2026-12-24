import type { Booking, Role } from '../domain/booking.js';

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
export const spokenDay = (date: string) => dayFormat.format(new Date(`${date}T12:00:00Z`));

const inMadrid = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-ES', { ...options, timeZone: 'Europe/Madrid' });
const momentDay = inMadrid({ day: 'numeric', month: 'long' });
const momentHour = inMadrid({ hour: '2-digit', minute: '2-digit' });
export const spokenMoment = (at: Date) => `${momentDay.format(at)} a las ${momentHour.format(at)}`;

const money = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
/** With a plain space: mails are plain text. */
export const euros = (cents: number) => money.format(cents / 100).replace(/\s/g, ' ');

/** «el cuidador» or «el dueño», for whoever has no account any more. */
const someone = ({ reader }: About) => (reader === 'owner' ? 'el cuidador' : 'el dueño');
export const nameFirst = (about: About) => about.otherName ?? someone(about).replace('el ', 'El ');
export const nameWithin = (about: About) => about.otherName ?? someone(about);

export const toThem = (about: About) =>
  about.otherName ? `a ${about.otherName}` : someone(about).replace('el ', 'al ');

/** «Paseos con Nora, lunes, 28 de diciembre.»: every mail starts by saying which booking it is. */
function which(about: About): string {
  const { service, from, to } = about.booking;
  const days = from === to ? spokenDay(from) : `del ${spokenDay(from)} al ${spokenDay(to)}`;
  return `${SERVICES[service]} con ${nameWithin(about)}, ${days}.`;
}

/** A mail about a booking: which one it is, and then what happened. */
export const mail = (about: About, subject: string, text: string, path?: string): BookingMail => ({
  subject,
  body: `${which(about)}\n\n${text}`,
  path: path ?? `/bookings/${about.booking.id}`,
});
