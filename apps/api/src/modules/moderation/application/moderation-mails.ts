import type { Mail } from '../../identity/application/mailer.port.js';

export const warningMail = (to: string, reason: string): Mail => ({
  to,
  subject: 'Un aviso sobre tu cuenta de Cuidacola',
  text: `Hola:\n\nTras revisar una denuncia, el equipo de Cuidacola te hace este aviso:\n\n${reason}\n\nTu cuenta sigue activa. Si vuelve a pasar, podríamos suspenderla.`,
});

export const suspensionMail = (
  to: string,
  reason: string,
  until: Date | null,
  appealUrl: string,
): Mail => ({
  to,
  subject: 'Tu cuenta de Cuidacola está suspendida',
  text: `Hola:\n\nTras revisar una denuncia, hemos suspendido tu cuenta${
    until
      ? ` hasta el ${until.toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'long' })}`
      : ' hasta que el equipo la reactive'
  }.\n\nMotivo:\n${reason}\n\nMientras dure no podrás entrar, y las reservas que tenías pendientes se han cancelado con devolución completa al dueño.\n\nSi crees que es un error, puedes pedir que otra persona del equipo lo revise durante 7 días:\n${appealUrl}`,
});

export const appealDecidedMail = (to: string, lifted: boolean, reason: string): Mail => ({
  to,
  subject: lifted
    ? 'Hemos levantado la suspensión de tu cuenta de Cuidacola'
    : 'Mantenemos la suspensión de tu cuenta de Cuidacola',
  text: `Hola:\n\nOtra persona del equipo ha revisado tu caso${
    lifted ? ' y ha levantado la suspensión: ya puedes entrar.' : ' y mantiene la suspensión.'
  }\n\nMotivo:\n${reason}\n\nEsta decisión es definitiva.`,
});

/** Without the reason, which is a note for the team. `reviewClosed`: they had asked for a review, not needed any more. */
export const suspensionLiftedMail = (
  to: string,
  reviewClosed: boolean,
  signInUrl: string,
): Mail => ({
  to,
  subject: 'Hemos levantado la suspensión de tu cuenta de Cuidacola',
  text: `Hola:\n\nHemos levantado la suspensión de tu cuenta: ya puedes entrar.${
    reviewClosed
      ? ' Con esto se cierra la revisión que habías pedido y no tienes que hacer nada más.'
      : ''
  }\n\nEntra aquí:\n${signInUrl}`,
});
