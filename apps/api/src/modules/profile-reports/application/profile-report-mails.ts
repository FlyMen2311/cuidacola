import type { Mail } from '../../identity/application/mailer.port.js';
import type { ProfileOutcome, ProfilePart } from '../domain/profile-report.js';

const day = (date: Date) =>
  date.toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid', day: 'numeric', month: 'long' });

/*
 * To who reports. Without an account anyone can write the address of somebody else, so it does not say
 * whose profile it is nor repeat the details: it would be a way to send insults through us.
 */
export const profileReportReceivedMail = (to: string): Mail => ({
  to,
  subject: 'Hemos recibido tu denuncia',
  text: 'Hola:\n\nHemos recibido tu denuncia sobre la ficha de un cuidador en Cuidacola. El equipo la revisará en un plazo de 48 horas y te escribiremos con lo que decida.\n\nEl cuidador no sabrá quién la ha denunciado.\n\nSi no has sido tú, no tienes que hacer nada.',
});

type Told = Exclude<ProfileOutcome, 'photo_removed' | 'hidden'> | 'photo' | 'hidden' | 'both';

/** The decision in one word: the two measures that go together are told at once. */
const toldAs = (outcomes: readonly ProfileOutcome[]): Told => {
  if (outcomes.length > 1) return 'both';
  const [only = 'kept'] = outcomes;
  return only === 'photo_removed' ? 'photo' : only;
};

const TO_REPORTER: Record<Told, { subject: string; what: string }> = {
  kept: {
    subject: 'Mantenemos la ficha que denunciaste',
    what: 'hemos decidido dejarla como está',
  },
  photo: {
    subject: 'Hemos retirado la foto de la ficha que denunciaste',
    what: 'hemos decidido retirar su foto. La ficha no saldrá en la búsqueda mientras no tenga otra',
  },
  gallery_removed: {
    subject: 'Hemos retirado fotos de la ficha que denunciaste',
    what: 'hemos decidido retirar una o varias fotos de su galería. El resto de la ficha sigue viéndose',
  },
  hidden: {
    subject: 'Hemos ocultado la ficha que denunciaste',
    what: 'hemos decidido ocultarla hasta que el cuidador la corrija',
  },
  both: {
    subject: 'Hemos ocultado la ficha que denunciaste',
    what: 'hemos decidido retirar su foto y ocultarla hasta que el cuidador la corrija',
  },
  suspended: {
    subject: 'Hemos actuado sobre la ficha que denunciaste',
    what: 'hemos suspendido la cuenta del cuidador, así que la ficha ya no se ve',
  },
  restored: {
    subject: 'Hemos quitado la medida sobre la ficha que denunciaste',
    what: 'otra persona del equipo ha vuelto a revisarla y ha decidido quitar la medida que tomamos',
  },
};

export const profileReportDecidedMail = (
  to: string,
  outcomes: readonly ProfileOutcome[],
  reportedAt: Date,
  reason: string,
): Mail => {
  const told = toldAs(outcomes);
  // Why someone is suspended is between them and the team.
  const why = told === 'suspended' ? '' : `\n\nMotivo:\n${reason}`;
  return {
    to,
    subject: TO_REPORTER[told].subject,
    text: `Hola:\n\nEl ${day(reportedAt)} denunciaste la ficha de un cuidador. Tras revisarla, ${TO_REPORTER[told].what}.${why}`,
  };
};

/* To the sitter: what to change and why, and never who reported it. The one of a suspension is of spec 011. */

const PARTS: Record<ProfilePart, string> = { name: 'tu nombre', description: 'tu presentación' };
const NO_PHOTO =
  'Mientras no subas otra foto, no sales en la búsqueda ni puedes recibir solicitudes nuevas. La que hemos retirado no se puede volver a subir.';
const GOING_ON = 'Las reservas y las solicitudes que ya tenías siguen adelante.';
const APPEAL =
  'Si crees que es un error, responde a este correo y cuéntanos por qué. Lo revisará otra persona del equipo.';

export const profileMeasureMail = (
  to: string,
  /** `hidden`: all that they have to change now, also what they were asked before. */
  { hidden, photoRemoved }: { hidden: readonly ProfilePart[]; photoRemoved: boolean },
  reason: string,
  editUrl: string,
): Mail => {
  const parts = hidden.map((part) => PARTS[part]).join(' y ');
  const hiding = `ha ocultado tu ficha por lo que dice en ${parts}`;
  const change = `Nadie más ve tu ficha ni puede enviarte solicitudes nuevas. En cuanto cambies ${parts}, volverá a verse sin que tengas que avisarnos.`;
  const done = [photoRemoved && 'ha retirado tu foto', hidden.length > 0 && hiding];
  const next = [hidden.length > 0 && change, photoRemoved && NO_PHOTO, GOING_ON];
  return {
    to,
    subject: hidden.length > 0 ? 'Hemos ocultado tu ficha de cuidador' : 'Hemos retirado tu foto',
    text: `Hola:\n\nEl equipo de Cuidacola ha revisado tu ficha de cuidador y ${done
      .filter(Boolean)
      .join(' y ')}.\n\nMotivo:\n${reason}\n\n${next
      .filter(Boolean)
      .join('\n\n')}\n\nPuedes cambiarlo aquí:\n${editUrl}\n\n${APPEAL}`,
  };
};

export const profileRestoredMail = (
  to: string,
  lifted: { hidden: boolean; photo: boolean },
  reason: string,
  editUrl: string,
): Mail => {
  const what = [
    lifted.hidden && 'Tu ficha ya no está oculta.',
    lifted.photo &&
      `La foto que retiramos no vuelve sola, pero puedes subirla otra vez si quieres:\n${editUrl}`,
  ];
  return {
    to,
    subject: 'Hemos quitado la medida sobre tu ficha de cuidador',
    text: `Hola:\n\nOtra persona del equipo ha revisado tu ficha de cuidador y ha quitado la medida que tomamos.\n\nMotivo:\n${reason}\n\n${what
      .filter(Boolean)
      .join('\n\n')}`,
  };
};
