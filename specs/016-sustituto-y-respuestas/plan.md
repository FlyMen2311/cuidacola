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
7. **Respuestas: tabla propia `review_reply`**, clave única `review_id`. La responde la persona
   valorada. Ventana: desde que la valoración es visible hasta 14 días después (visible = la fecha de la segunda
   valoración, o fin + 14 días si solo escribió una parte).
8. **Moderación:** una respuesta se denuncia con el flujo de la 011 (sobre la reserva y la persona que escribió).
   Se añade a la decisión del equipo la opción **ocultar la respuesta** (`hidden_at`); una respuesta oculta no sale
   en la ficha ni cuenta en nada.
9. **Borrado de cuenta y datos (RGPD):** las respuestas se borran con su autor y salen en sus datos, como las
   valoraciones (009 FR-006).

## Modelo de datos

Una tabla nueva, migración sin tocar las existentes:

| Campo        | Tipo        | Notas                                                    |
| ------------ | ----------- | -------------------------------------------------------- |
| `review_id`  | texto       | la valoración que contesta; única, se borra con ella     |
| `author_id`  | texto       | quien responde (la persona valorada); borrado en cascada |
| `body`       | texto       | hasta 1000 caracteres (`MAX_COMMENT`)                    |
| `created_at` | timestamptz | por defecto ahora                                        |
| `hidden_at`  | timestamptz | nulo salvo que el equipo la oculte                       |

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

# Plan de la ampliación A

Estado: **borrador** (2026-12-16), escrito con las tres recomendaciones de la spec. Si cambia alguna, cambia el plan.
Sin dependencias nuevas y sin tocar dinero.

## Constitución

| Principio                    | Cómo se cumple                                                                                       |
| ---------------------------- | ---------------------------------------------------------------------------------------------------- |
| I. La spec va primero        | Ampliación de la 016 con plan y tareas; nada de código hasta aprobarla.                              |
| III. Hexagonal               | Las reglas (quién denuncia, motivo, quién decide) van en el dominio de `reviews`, con pruebas antes. |
| V. Contratos compatibles     | Solo se añaden rutas y un campo, salvo una que se retira (decisión A5).                              |
| XII. Mejor que lo que existe | Motivo siempre comunicado a las dos partes y plazo de 48 horas visible en el panel.                  |

## Decisiones

- **A1. Tabla propia `reply_report`, no la `report` de la 011.** Aquella exige reserva y persona, y es única por reserva y
  denunciante. Forzar ahí un caso distinto rompería esa regla y mezclaría las prioridades (FR-013).
- **A2. Registro `reply_decision` de solo inserción**, sin claves hacia cuentas ni respuestas y con el mismo disparador que
  `report_decision`. `review_reply.hidden_at` sigue diciendo si se ve; el registro dice por qué.
- **A3. La decisión es por respuesta, no por denuncia:** una transacción bloquea la respuesta, guarda la decisión,
  cambia `hidden_at` y cierra las denuncias abiertas. Dos administradores a la vez: el segundo recibe 409.
- **A4. Los correos salen después de guardar**, como en `Moderation`. Un fallo del correo no deshace la decisión.
- **A5. Se retira `PUT /v1/admin/bookings/{id}/reviews/{direction}/reply/hidden`.** Oculta sin motivo (FR-018). No la usa ninguna
  pantalla ni ha salido a producción, así que no hay apps instaladas que romper.
- **A6. Una respuesta que no puedes ver da 404**, exista o no: oculta, aún en doble ciego, o de una reserva ajena cuando no es
  pública (las respuestas de los dueños solo las ven las dos partes).

## Modelo de datos

Una migración; las tablas actuales no cambian.

| Tabla            | Campos                                                                                                                                          |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `reply_report`   | `id`, `reply_id` (cascada), `reporter_id` (nulo sin cuenta, cascada), `name` y `email` (solo sin cuenta), `reason`, `details`, `status`, fechas |
| `reply_decision` | `id`, `reply_id`, `decided_by`, `outcome` (`hidden`, `kept`, `restored`), `reason`, `decided_at`                                                |

Únicas por respuesta y cuenta, y por respuesta y correo en minúsculas.

## Contratos

- `reply` gana un campo `id` en la ficha pública y en la reserva.
- `POST /v1/review-replies/{id}/reports` con `{ reason, details, name?, email? }`. 204; 404 (no visible), 409 (ya denunciada o es
  tuya), 422 (sin cuenta y sin correo, u «otro» sin detalle), 429.
- `GET /v1/admin/reply-reports` y `GET /v1/admin/reply-reports/{replyId}`: cola y ficha.
- `PUT /v1/admin/review-replies/{id}/decision` con `{ outcome, reason }`. 204; 403 (conflicto de interés), 404, 409, 422.

## Riesgos

- **Correo a direcciones sin verificar** (denuncia sin cuenta): alguien podría poner el de otra persona. Se limita por red, hay una
  por correo y respuesta, y el mensaje no incluye el texto que escribió quien denuncia.
- **Cuentas borradas:** si el autor se va, su respuesta y sus denuncias se borran; el registro de decisiones queda sin el texto.
