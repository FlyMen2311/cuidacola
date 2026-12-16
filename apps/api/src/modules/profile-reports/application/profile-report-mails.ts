import type { Mail } from '../../identity/application/mailer.port.js';

/*
 * To who reports. Without an account anyone can write the address of somebody else, so it does not say
 * whose profile it is nor repeat the details: it would be a way to send insults through us.
 */
export const profileReportReceivedMail = (to: string): Mail => ({
  to,
  subject: 'Hemos recibido tu denuncia',
  text: 'Hola:\n\nHemos recibido tu denuncia sobre la ficha de un cuidador en Cuidacola. El equipo la revisará en un plazo de 48 horas y te escribiremos con lo que decida.\n\nEl cuidador no sabrá quién la ha denunciado.\n\nSi no has sido tú, no tienes que hacer nada.',
});
