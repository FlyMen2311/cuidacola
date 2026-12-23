# Plan 037: Revisa tu correo

Estado: **aprobado el 2026-12-23** por el product owner.

## Decisiones

- **D1. La API no cambia:** `/send-verification-email` ya existe, tiene límite de envíos y contesta igual haya o no cuenta (FR-001).
- **D2. El mismo enlace de vuelta:** `signUp` devuelve el `callbackURL` que mandó, y el reenvío usa ese. En el móvil lleva el mismo
  código de `session-link.ts`, renovado una hora: uno nuevo dejaría sin efecto el primer correo.
- **D3. La espera se ve en el botón,** con una cuenta atrás de 60 segundos. Solo evita pulsar de más; el límite lo pone la API.
- **D4. Corregir es volver al formulario,** que sigue montado: se vacía la contraseña y se enfoca el correo.
- **D5. La pantalla se separa** de `sign-up.tsx` en `features/auth/check-your-mail.tsx`, con los componentes que ya hay.

## Constitución

- I: no toca el dominio ni la API. IV: no se guardan datos nuevos ni se escribe el correo en ningún registro.

## Pruebas

- Primero, en el navegador: reenviar y abrir cada enlace, corregir el correo, y el fallo de conexión al reenviar.
- En la app: que el reenvío usa el mismo enlace y renueva el código.
- A mano en Android: el camino completo con el segundo correo.
