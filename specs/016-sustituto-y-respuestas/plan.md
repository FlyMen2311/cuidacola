# Plan de la spec 016: Sustituto al cancelar y respuesta a valoraciones

Estado: **borrador** (2026-12-13), pendiente de aprobar. Spec: `spec.md` (aprobada).
Sin dependencias nuevas, sin cambios en pagos, comisión ni política de cancelación.

## Contexto técnico (lo que ya existe y se reutiliza)

- **Cancelación del cuidador:** `Bookings.setStatus` aplica el cambio y avisa a la otra parte con
  `BookingNotifier.notify`. El correo (`mail-booking-notifier.ts`) ya trae un enlace a `/search?service&pet`.
- **Búsqueda:** `SitterSearch` (sitters/domain) filtra por origen, radio, servicio, mascota, tamaño y precio, pero **no por fechas**.
- **Hueco de agenda:** `hasRoom(booking, accepted, maxPets)` (bookings/domain) y `BookingRepository.fits`.
  Los días de la semana viven en la oferta del cuidador (`weekdays`).
- **Valoraciones:** `Review`, `revealed(booking, bothWrote, now)` y `REVIEW_WINDOW_DAYS = 14` (reviews/domain).
- **Denuncias:** `Report` se anota sobre una reserva y una persona (reports/domain), con `MAX_DETAILS = 1000`.
- **Sanciones y bloqueos:** módulos `moderation` y `blocks`; la búsqueda ya los aplica.

## Constitución

| Principio                             | Cómo se cumple                                                                                         |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| I. La spec va primero                 | Spec 016 aprobada el 2026-12-13; este plan y `tasks.md` esperan aprobación antes de tocar código.      |
| II. El dinero es sagrado              | Nada mueve dinero: la reserva nueva entra por el flujo normal y se cobra como siempre (008).           |
| III. Hexagonal donde hay reglas       | Reglas en dominio (quién puede cubrir, ventana de respuesta); adaptadores solo traducen.               |
| V. Contratos compatibles              | Solo se añaden endpoints y campos opcionales; `pnpm api:generate` y cliente al día.                    |
| IX. No construir antes de necesitarlo | Una tabla nueva y dos casos de uso; sin colas, cachés ni librerías.                                    |
| XI. La causa, no el síntoma           | Se arregla el aviso de la 010 (enlace sin fechas) en su origen: el dueño llega a una lista con fechas. |

## Decisiones

1. **Sustitutos: se calculan al pedirlos, no se guardan.** `GET /v1/me/bookings/{id}/substitutes`, solo para el
   dueño de una reserva `cancelled` con `cancelledBy = sitter`. Razón: la disponibilidad cambia cada hora; una lista
   guardada caducaría. Alternativa descartada: calcularla al cancelar y enviarla por correo (queda vieja).
2. **Reutiliza la búsqueda, no la duplica.** El caso de uso `Substitutes` (en `bookings/application`) pide
   candidatos a `SitterRepository` con el origen del dueño, el servicio, la especie, el tamaño y la ordenación
   «recomendados», y filtra después con la regla de hueco de la reserva y los días de la semana de la oferta.
   Una página de 20 candidatos es pequeña: se evita meter fechas en la consulta SQL de la búsqueda.
3. **Sin sanciones ni bloqueos:** el filtro de la búsqueda ya los excluye; se añaden además el cuidador que
   canceló y los bloqueos en cualquiera de los dos sentidos con el dueño.
4. **Precio:** cada candidato lleva `totalCents` (el que vería al reservar) y `differenceCents` frente al total de
   la reserva cancelada. El cálculo usa la función de precio que ya usa la reserva, no una copia.
5. **Prerrelleno:** la pantalla de reservar acepta servicio, fechas, sitter y mascotas por la dirección. El
   toque en un sustituto lleva a esa pantalla; nada se envía sin que el dueño pulse.
6. **Aviso:** el correo de cancelación deja de enlazar a la búsqueda y enlaza a la reserva (que muestra los
   sustitutos); conserva el enlace antiguo como segunda opción.
7. **Respuestas: tabla propia `review_reply`**, clave única `(booking_id, direction)`. La responde la persona
   valorada. Ventana: desde que la valoración es visible hasta 14 días después (visible = la fecha de la segunda
   valoración, o fin + 14 días si solo escribió una parte).
8. **Moderación:** una respuesta se denuncia con el flujo de la 011 (sobre la reserva y la persona que escribió).
   Se añade a la decisión del equipo la opción **ocultar la respuesta** (`hidden_at`); una respuesta oculta no sale
   en la ficha ni cuenta en nada.
9. **Borrado de cuenta y datos (RGPD):** las respuestas se borran con su autor y salen en sus datos, como las
   valoraciones (009 FR-006).

## Modelo de datos

Una tabla nueva, migración sin tocar las existentes:

| Campo        | Tipo        | Notas                                                            |
| ------------ | ----------- | ---------------------------------------------------------------- |
| `booking_id` | uuid        | reserva de la valoración; clave con `direction`                  |
| `direction`  | texto       | `owner_to_sitter` o `sitter_to_owner` (la valoración contestada) |
| `author_id`  | texto       | quien responde (la persona valorada); borrado en cascada         |
| `body`       | texto       | hasta 1000 caracteres (`MAX_COMMENT`)                            |
| `created_at` | timestamptz | por defecto ahora                                                |
| `hidden_at`  | timestamptz | nulo salvo que el equipo la oculte                               |

## Contratos (solo añadidos)

- `GET /v1/me/bookings/{id}/substitutes` → lista con `sitterId`, nombre, ciudad, nota, `totalCents`, `differenceCents`, `from`, `to`, `service`.
  Errores: 404 si no es suya, 409 si la reserva no fue cancelada por el cuidador.
- `POST /v1/me/bookings/{id}/reviews/{direction}/reply` con `{ body }`. Errores: 403 (no es la persona valorada),
  409 (ya respondió, aún no visible o plazo vencido), 422 (texto vacío o demasiado largo).
- Las valoraciones públicas de la ficha ganan un campo opcional `reply { body, createdAt }`.
- Admin: acción «ocultar respuesta» sobre una denuncia.

## Pruebas

Primero las pruebas, como en el resto del proyecto (método de desarrollo guiado por pruebas):

- Unitarias del dominio: quién puede cubrir (días, hueco, mascotas) y ventana de respuesta.
- E2E con base de datos real (como `payment-deadline.e2e.spec.ts`): cancelar → sustitutos → solicitud nueva;
  responder, repetir (409), fuera de plazo, ocultar.
- Pantallas: lista de sustitutos, caja de respuesta y respuesta bajo la valoración; 360 px y escritorio.

## Guía para validar (manual, local)

1. Levantar el entorno (`docker compose up -d`), crear dos cuidadoras con oferta y un dueño con reserva aceptada.
2. La primera cuidadora cancela: el dueño ve a la segunda con la diferencia de precio y llega al formulario relleno.
3. Terminar una reserva, valorar los dos lados, responder desde ambos: cada respuesta sale bajo su valoración.
4. Denunciar una respuesta desde el panel y ocultarla: desaparece de la ficha.

## Riesgos

- El filtro por fechas puede dejar la lista vacía en poblaciones pequeñas: es el caso «nadie libre» de la spec (historia 1.4).
- Doble envío de la respuesta: lo impide la clave única; la pantalla desactiva el botón al enviar.
