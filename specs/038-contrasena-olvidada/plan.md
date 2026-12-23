# Plan 038: Contraseña olvidada

Estado: **aprobado el 2026-12-23** por el product owner.

## Decisiones

- **D1. La API no cambia:** `/request-password-reset` ya se puede repetir, tiene límite y contesta igual haya o no cuenta.
- **D2. Una sola pieza:** la espera, el reenvío y sus avisos salen de `check-your-mail.tsx` (037) y los usan las dos pantallas.
- **D3. El enlace que no sirve:** el código `INVALID_TOKEN` al guardar lleva a la misma pantalla que un enlace sin `token`.
- **D4. El destino viaja** en `next` de `/sign-in` a `/forgot-password`, al enlace del correo, a `/reset-password` y de vuelta a
  `/sign-in`, siempre por `nextPath`.

## Constitución

- I: no toca el dominio ni la API. IV: no se guardan datos nuevos.

## Pruebas

- Primero, en el navegador: reenviar, corregir, usar dos veces el mismo enlace, y llegar a la reserva con la contraseña nueva.
- A mano en Android: el camino completo, con el enlace del correo.
