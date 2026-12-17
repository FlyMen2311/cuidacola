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

/** «a, b y c». */
const list = (parts: string[]) =>
  parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts.at(-1)}` : parts.join('');

interface Told {
  subject: string;
  what: string;
}

const TO_REPORTER: Record<ProfileOutcome, Told> = {
  kept: {
    subject: 'Mantenemos la ficha que denunciaste',
    what: 'hemos decidido dejarla como está',
  },
  photo_removed: {
    subject: 'Hemos retirado la foto de la ficha que denunciaste',
    what: 'hemos decidido retirar su foto. La ficha no saldrá en la búsqueda mientras no tenga otra',
  },
  gallery_removed: {
    subject: 'Hemos retirado fotos de la ficha que denunciaste',
    what: 'hemos decidido retirar una o varias fotos de su galería',
  },
  hidden: {
    subject: 'Hemos ocultado la ficha que denunciaste',
    what: 'hemos decidido ocultarla hasta que el cuidador la corrija',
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

/** The measures that go together are told at once, under what matters most: that nobody sees it now. */
const toldAs = (outcomes: readonly ProfileOutcome[]): Told => {
  const [only = 'kept'] = outcomes;
  if (outcomes.length <= 1) return TO_REPORTER[only];
  const hidden = outcomes.includes('hidden');
  const photo = outcomes.includes('photo_removed');
  const done = [
    ...(photo ? ['retirar su foto'] : []),
    ...(outcomes.includes('gallery_removed') ? ['retirar fotos de su galería'] : []),
    ...(hidden ? ['ocultarla hasta que el cuidador la corrija'] : []),
  ];
  const { subject } = TO_REPORTER[hidden ? 'hidden' : 'gallery_removed'];
  const search = hidden ? '' : '. La ficha no saldrá en la búsqueda mientras no tenga otra';
  return { subject, what: `hemos decidido ${list(done)}${search}` };
};

export const profileReportDecidedMail = (
  to: string,
  outcomes: readonly ProfileOutcome[],
  reportedAt: Date,
  reason: string,
): Mail => {
  const { subject, what } = toldAs(outcomes);
  // Why someone is suspended is between them and the team.
  const why = outcomes.includes('suspended') ? '' : `\n\nMotivo:\n${reason}`;
  return {
    to,
    subject,
    text: `Hola:\n\nEl ${day(reportedAt)} denunciaste la ficha de un cuidador. Tras revisarla, ${what}.${why}`,
  };
};

/* To the sitter: what to change and why, and never who reported it. The one of a suspension is of spec 011. */

const PARTS: Record<ProfilePart, string> = { name: 'tu nombre', description: 'tu presentación' };
const NO_PHOTO =
  'Mientras no subas otra foto, no sales en la búsqueda ni puedes recibir solicitudes nuevas. La que hemos retirado no se puede volver a subir.';
const NOT_AGAIN =
  'Lo que hemos retirado de tu galería no se puede volver a subir. Las demás fotos siguen como estaban.';
const STILL_SEEN = 'Esto, por sí solo, no oculta tu ficha.';
const GOING_ON = 'Las reservas y las solicitudes que ya tenías siguen adelante.';
const APPEAL =
  'Si crees que es un error, responde a este correo y cuéntanos por qué. Lo revisará otra persona del equipo.';

export const profileMeasureMail = (
  to: string,
  /** `hidden`: all that they have to change now, also what they were asked before. */
  {
    hidden,
    photoRemoved,
    galleryRemoved,
  }: {
    hidden: readonly ProfilePart[];
    photoRemoved: boolean;
    /** How many photos of their gallery. */
    galleryRemoved: number;
  },
  reason: string,
  editUrl: string,
): Mail => {
  const parts = hidden.map((part) => PARTS[part]).join(' y ');
  const hiding = `ha ocultado tu ficha por lo que dice en ${parts}`;
  const change = `Nadie más ve tu ficha ni puede enviarte solicitudes nuevas. En cuanto cambies ${parts}, volverá a verse sin que tengas que avisarnos.`;
  const ofGallery = galleryRemoved === 1 ? 'una foto' : `${galleryRemoved} fotos`;
  const done = [
    ...(photoRemoved ? ['ha retirado tu foto'] : []),
    ...(galleryRemoved > 0 ? [`ha retirado ${ofGallery} de tu galería`] : []),
    ...(hidden.length > 0 ? [hiding] : []),
  ];
  // It does not stop anything by itself (spec 019, D9).
  const onlyGallery = hidden.length === 0 && !photoRemoved;
  const next = [
    hidden.length > 0 && change,
    photoRemoved && NO_PHOTO,
    galleryRemoved > 0 && NOT_AGAIN,
    onlyGallery ? STILL_SEEN : GOING_ON,
  ];
  const subject =
    hidden.length > 0
      ? 'Hemos ocultado tu ficha de cuidador'
      : photoRemoved
        ? 'Hemos retirado tu foto'
        : `Hemos retirado ${ofGallery} de tu galería`;
  return {
    to,
    subject,
    text: `Hola:\n\nEl equipo de Cuidacola ha revisado tu ficha de cuidador y ${list(done)}.\n\nMotivo:\n${reason}\n\n${next
      .filter(Boolean)
      .join(
        '\n\n',
      )}\n\n${onlyGallery ? 'Aquí puedes ver tus fotos' : 'Puedes cambiarlo aquí'}:\n${editUrl}\n\n${APPEAL}`,
  };
};

export const profileRestoredMail = (
  to: string,
  lifted: { hidden: boolean; photo: boolean; gallery: boolean },
  reason: string,
  editUrl: string,
): Mail => {
  const what = [
    lifted.hidden && 'Tu ficha ya no está oculta.',
    lifted.photo &&
      `La foto que retiramos no vuelve sola, pero puedes subirla otra vez si quieres:\n${editUrl}`,
    lifted.gallery &&
      `Las fotos que retiramos de tu galería no vuelven solas, pero puedes subirlas otra vez si quieres:\n${editUrl}`,
  ];
  return {
    to,
    subject: 'Hemos quitado la medida sobre tu ficha de cuidador',
    text: `Hola:\n\nOtra persona del equipo ha revisado tu ficha de cuidador y ha quitado la medida que tomamos.\n\nMotivo:\n${reason}\n\n${what
      .filter(Boolean)
      .join('\n\n')}`,
  };
};
