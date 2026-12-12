import type { Mail } from '../../identity/application/mailer.port.js';

export const warningMail = (to: string, reason: string): Mail => ({
  to,
  subject: 'Un aviso sobre tu cuenta de Cuidacola',
  text: `Hola:\n\nTras revisar una denuncia, el equipo de Cuidacola te hace este aviso:\n\n${reason}\n\nTu cuenta sigue activa. Si vuelve a pasar, podríamos suspenderla.`,
});

export const suspensionMail = (to: string, reason: string, until: Date | null): Mail => ({
  to,
  subject: 'Tu cuenta de Cuidacola está suspendida',
  text: `Hola:\n\nTras revisar una denuncia, hemos suspendido tu cuenta${
    until
      ? ` hasta el ${until.toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'long' })}`
      : ' hasta que el equipo la reactive'
  }.\n\nMotivo:\n${reason}\n\nMientras dure no podrás entrar, y las reservas que tenías pendientes se han cancelado con devolución completa al dueño.`,
});
