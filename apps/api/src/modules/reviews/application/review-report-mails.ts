import type { Mail } from '../../identity/application/mailer.port.js';

/** To who reports. Like those about answers, it never repeats what anyone wrote. */
export const reviewReportReceivedMail = (to: string): Mail => ({
  to,
  subject: 'Hemos recibido tu denuncia',
  text: 'Hola:\n\nHemos recibido tu denuncia sobre una valoración en Cuidacola. El equipo la revisará en un plazo de 48 horas y te escribiremos con lo que decida.\n\nQuien escribió la valoración no sabrá quién la ha denunciado.\n\nSi no has sido tú, no tienes que hacer nada.',
});
