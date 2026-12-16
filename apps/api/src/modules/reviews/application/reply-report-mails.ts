import type { Mail } from '../../identity/application/mailer.port.js';
import type { ReplyOutcome } from '../domain/reply-report.js';

const day = (date: Date) =>
  date.toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'long' });

/*
 * To who reports. Without an account anyone can write the address of somebody else, so these never
 * repeat the answer, the name or the details: they would be a way to send insults through us.
 */

export const reportReceivedMail = (to: string): Mail => ({
  to,
  subject: 'Hemos recibido tu denuncia',
  text: 'Hola:\n\nHemos recibido tu denuncia sobre una respuesta a una valoración en Cuidacola. El equipo la revisará en un plazo de 48 horas y te escribiremos con lo que decida.\n\nQuien escribió la respuesta no sabrá quién la ha denunciado.\n\nSi no has sido tú, no tienes que hacer nada.',
});

const TO_REPORTER: Record<ReplyOutcome, { subject: string; what: string }> = {
  hidden: {
    subject: 'Hemos ocultado la respuesta que denunciaste',
    what: 'hemos decidido ocultarla: ya no se ve en Cuidacola',
  },
  kept: {
    subject: 'Mantenemos la respuesta que denunciaste',
    what: 'hemos decidido mantenerla',
  },
  restored: {
    subject: 'La respuesta que denunciaste vuelve a verse',
    what: 'otra persona del equipo ha vuelto a revisarla y ha decidido que se vea de nuevo',
  },
};

export const reportDecidedMail = (
  to: string,
  outcome: ReplyOutcome,
  reportedAt: Date,
  reason: string,
): Mail => ({
  to,
  subject: TO_REPORTER[outcome].subject,
  text: `Hola:\n\nEl ${day(reportedAt)} denunciaste una respuesta a una valoración. Tras revisarla, ${TO_REPORTER[outcome].what}.\n\nMotivo:\n${reason}`,
});

/* To the author: their own words and the reason, and never that of who reported it. */

export const replyHiddenMail = (to: string, body: string, reason: string): Mail => ({
  to,
  subject: 'Hemos ocultado tu respuesta a una valoración',
  text: `Hola:\n\nEl equipo de Cuidacola ha revisado esta respuesta tuya y la ha ocultado, así que ya no la ve nadie:\n\n«${body}»\n\nMotivo:\n${reason}\n\nLa valoración a la que contestaba no cambia, y tu cuenta tampoco.\n\nSi crees que es un error, responde a este correo y cuéntanos por qué. Lo revisará otra persona del equipo.`,
});

export const replyRestoredMail = (to: string, body: string, reason: string): Mail => ({
  to,
  subject: 'Tu respuesta a una valoración vuelve a verse',
  text: `Hola:\n\nOtra persona del equipo ha revisado tu respuesta y ha decidido que se vea de nuevo:\n\n«${body}»\n\nMotivo:\n${reason}`,
});
