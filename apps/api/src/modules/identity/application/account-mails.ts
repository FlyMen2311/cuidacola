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

/** `web` is where the app is served: the links open a screen and give no access to the account. */
export const existingAccountMail = (to: string, web: string): Mail => ({
  to,
  subject: 'Ya tienes cuenta en Cuidacola',
  text: `Alguien ha intentado registrarse con tu correo, que ya tiene cuenta.\n\nSi has sido tú, entra aquí:\n${web}/sign-in\n\nSi no recuerdas tu contraseña, elige otra:\n${web}/forgot-password\n\nSi no has sido tú, no hace falta que hagas nada: tu cuenta sigue igual.`,
});

export const accountDeletedMail = (to: string): Mail => ({
  to,
  subject: 'Tu cuenta de Cuidacola se ha borrado',
  text: 'Hemos borrado tu cuenta y tus datos personales, como pediste. Si no has sido tú, responde a este correo.',
});
