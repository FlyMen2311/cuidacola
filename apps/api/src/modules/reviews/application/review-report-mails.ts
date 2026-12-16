import type { Mail } from '../../identity/application/mailer.port.js';
import type { ReviewOutcome, WithdrawalCause } from '../domain/review-report.js';

const day = (date: Date) =>
  date.toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'long' });

/*
 * To who reports. Without an account anyone can write the address of somebody else, so these never say
 * what the review says nor who it is about.
 */

export const reviewReportReceivedMail = (to: string): Mail => ({
  to,
  subject: 'Hemos recibido tu denuncia',
  text: 'Hola:\n\nHemos recibido tu denuncia sobre una valoración en Cuidacola. El equipo la revisará en un plazo de 48 horas y te escribiremos con lo que decida.\n\nQuien escribió la valoración no sabrá quién la ha denunciado.\n\nSi no has sido tú, no tienes que hacer nada.',
});

const TO_REPORTER: Record<ReviewOutcome, { subject: string; what: string }> = {
  kept: {
    subject: 'Mantenemos la valoración que denunciaste',
    what: 'hemos decidido dejarla como está',
  },
  comment_hidden: {
    subject: 'Hemos ocultado el comentario que denunciaste',
    what: 'hemos decidido ocultar el comentario. Las estrellas se siguen viendo y cuentan en la nota, porque son la opinión de quien tuvo la reserva',
  },
  withdrawn: {
    subject: 'Hemos retirado la valoración que denunciaste',
    what: 'hemos decidido retirarla: ya no se ve y no cuenta en la nota',
  },
  restored: {
    subject: 'La valoración que denunciaste vuelve a verse',
    what: 'otra persona del equipo ha vuelto a revisarla y ha decidido que se vea completa y cuente en la nota',
  },
};

export const reviewReportDecidedMail = (
  to: string,
  outcome: ReviewOutcome,
  reportedAt: Date,
  reason: string,
): Mail => ({
  to,
  subject: TO_REPORTER[outcome].subject,
  text: `Hola:\n\nEl ${day(reportedAt)} denunciaste una valoración. Tras revisarla, ${TO_REPORTER[outcome].what}.\n\nMotivo:\n${reason}`,
});

/* To the author: their own words and the reason, and never that of who reported it. */

/** What they wrote, as they wrote it. */
export interface WrittenBy {
  rating: number;
  comment: string | null;
  authorName: string;
  subjectName: string;
}

const CAUSES: Record<WithdrawalCause, string> = {
  not_this_care: 'no habla del cuidado de esa reserva',
  fake: 'cuenta algo que no ocurrió',
  pressured: 'se escribió bajo presión',
};
const APPEAL =
  'Si crees que es un error, responde a este correo y cuéntanos por qué. Lo revisará otra persona del equipo.';
const quoted = (comment: string | null) => (comment ? `\n\n«${comment}»` : '');

export const commentHiddenMail = (to: string, review: WrittenBy, reason: string): Mail => ({
  to,
  subject: 'Hemos ocultado el comentario de tu valoración',
  text: `Hola:\n\nEl equipo de Cuidacola ha revisado el comentario que escribiste sobre ${review.subjectName} y lo ha ocultado, así que ya no lo ve nadie más:${quoted(review.comment)}\n\nMotivo:\n${reason}\n\nTus estrellas (${review.rating} de 5) siguen viéndose y contando en su nota. No puedes cambiar el comentario ni escribir otro.\n\n${APPEAL}`,
});

export const reviewWithdrawnMail = (
  to: string,
  review: WrittenBy,
  cause: WithdrawalCause,
  reason: string,
): Mail => ({
  to,
  subject: 'Hemos retirado tu valoración',
  text: `Hola:\n\nEl equipo de Cuidacola ha revisado tu valoración sobre ${review.subjectName} (${review.rating} de 5) y la ha retirado porque, según hemos podido ver, ${CAUSES[cause]}.${quoted(review.comment)}\n\nMotivo:\n${reason}\n\nYa no la ve nadie más y no cuenta en su nota. No puedes escribir otra sobre la misma reserva.\n\n${APPEAL}`,
});

export const reviewRestoredMail = (to: string, review: WrittenBy, reason: string): Mail => ({
  to,
  subject: 'Tu valoración vuelve a verse completa',
  text: `Hola:\n\nOtra persona del equipo ha revisado tu valoración sobre ${review.subjectName} (${review.rating} de 5) y ha decidido que se vea completa y cuente en su nota.${quoted(review.comment)}\n\nMotivo:\n${reason}`,
});

/** To the person it is about, when their rating changes and they did not report it (FR-013). */
export const ratingChangedMail = (
  to: string,
  review: WrittenBy,
  outcome: 'withdrawn' | 'restored',
): Mail => ({
  to,
  subject: 'Tu nota en Cuidacola ha cambiado',
  text: `Hola:\n\nEl equipo de Cuidacola ha ${
    outcome === 'withdrawn'
      ? `retirado la valoración que ${review.authorName} escribió sobre ti (${review.rating} de 5). Ya no se ve y no cuenta en tu nota media`
      : `vuelto a revisar la valoración que ${review.authorName} escribió sobre ti (${review.rating} de 5). Se ve de nuevo y cuenta en tu nota media`
  }.\n\nNo tienes que hacer nada.`,
});
