import type { Mail } from './mailer.port.js';

export const verificationMail = (to: string, url: string): Mail => ({
  to,
  subject: 'Confirma tu correo en Cuidacola',
  text: `¡Hola!\n\nConfirma tu correo para empezar a usar Cuidacola:\n${url}\n\nEl enlace caduca en una hora. Si no has creado una cuenta, ignora este mensaje.`,
});

export const resetPasswordMail = (to: string, url: string): Mail => ({
  to,
  subject: 'Cambia tu contraseña de Cuidacola',
  text: `Para elegir una contraseña nueva abre este enlace:\n${url}\n\nCaduca en una hora y solo sirve una vez. Si no lo has pedido, ignora este mensaje.`,
});

export const existingAccountMail = (to: string): Mail => ({
  to,
  subject: 'Ya tienes cuenta en Cuidacola',
  text: 'Alguien ha intentado registrarse con tu correo. Si has sido tú, inicia sesión o recupera tu contraseña.',
});

export const accountDeletedMail = (to: string): Mail => ({
  to,
  subject: 'Tu cuenta de Cuidacola se ha borrado',
  text: 'Hemos borrado tu cuenta y tus datos personales, como pediste. Si no has sido tú, responde a este correo.',
});
