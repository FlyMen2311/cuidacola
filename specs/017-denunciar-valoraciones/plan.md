# Plan de la spec 017: Denunciar valoraciones

Estado: **aprobado el 2026-12-16** por el product owner. Spec: `spec.md` (aprobada el mismo día).
Sin dependencias nuevas. No cambia pagos, cancelaciones ni cómo se calcula la nota.

## Contexto técnico (lo que ya existe y se reutiliza)

- **Denuncias de respuestas (016):** reglas en `reviews/domain/reply-report.ts`, caso de uso `ReplyReports`, correos, cola,
  ficha, decisión, pantalla de denuncia, pestaña del panel y borrado a los 6 meses.
- **Qué valoraciones se ven:** el fragmento SQL `visibleReview` (`database/review-visibility.ts`). Lo usan la ficha, la media, el
  orden de la búsqueda, la denuncia de respuestas y la descarga de datos.
- **La reserva no usa ese fragmento:** `Reviews.ofBooking` decide con `revealed()`. Hay que tratarla aparte.

## Constitución

| Principio                    | Cómo se cumple                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------------- |
| I. La spec va primero        | Spec aprobada; plan y tareas aprobados antes de tocar código.                                     |
| III. Hexagonal               | Causas, medidas y quién decide van en el dominio de `reviews`, con pruebas antes.                 |
| V. Contratos compatibles     | Solo se añaden rutas y campos. `comment` ya podía venir vacío.                                    |
| IX. No construir de más      | Se generaliza lo de la 016 en vez de copiarlo. Sin filtros automáticos ni colas.                  |
| XI. La causa, no el síntoma  | La retirada se aplica en el fragmento común, no en cada consulta: así no se queda a medias.       |
| XII. Mejor que lo que existe | Una crítica cierta con un insulto conserva su nota, y se explica cómo funcionan las valoraciones. |

## Decisiones

- **D1. Una sola tabla de denuncias de textos.** `reply_report` pasa a `text_report`, con `reply_id` **o** `review_id` (una regla de
  la base de datos exige exactamente uno), y `reply_decision` a `text_decision`, con `target` y `target_id`. La migración conserva
  los datos y el bloqueo que impide editar o borrar decisiones. Alternativa descartada: dos tablas gemelas, que duplicarían el
  borrado a los 6 meses, la descarga de datos y los correos.
- **D2. El estado vive en la valoración:** `comment_hidden_at` y `withdrawn_at`. No se borra nada, así se puede deshacer.
- **D3. La retirada entra en `visibleReview`.** Todo lo que ya lo usa deja de verla y de contarla sin tocar cada consulta. La
  parte que mira si la otra persona ya valoró **no** cambia, para no alterar el doble ciego (FR-009).
- **D4. En la reserva:** quien la escribió ve la suya con «Comentario oculto» o «Retirada por el equipo». La otra parte ve lo mismo
  que en la ficha. A una valoración retirada no se puede responder; a una con el comentario oculto, sí, en su plazo.
- **D5. La causa es un dato, no solo texto.** Retirar exige `cause`: `not_this_care`, `fake` o `pressured`. La decisión guarda también
  las estrellas, para vigilar si solo se retiran malas aunque la valoración se borre después.
- **D6. Qué se puede decidir.** Con denuncias abiertas: mantener, ocultar (si hay comentario a la vista) o retirar. Sin ellas, solo
  deshacer, y lo hace otro administrador. Deshacer devuelve la valoración entera, con comentario y nota.
- **D7. Dos listas en la API, una en pantalla.** Las valoraciones tienen sus rutas y la pestaña «Respuestas» pasa a llamarse
  «Valoraciones»: mezcla las dos colas por antigüedad y dice qué es cada una. Así no cambia ninguna ruta actual.
- **D8. «No estoy de acuerdo con la nota»** sale en el formulario como una opción que explica por qué no se retira y no deja
  enviar. Quien la busca la encuentra, y no elige otro motivo a ciegas. La API no la conoce.
- **D9. La explicación** se despliega bajo «Valoraciones», sin salir de la ficha. Cada frase corresponde a una regla del código; si
  cambia el plazo, el texto usa el mismo número.

## Modelo de datos

Dos migraciones seguidas: la `0029` solo cambia el nombre de las tablas y la `0030`, las columnas. El generador de migraciones falla
si se hacen las dos cosas a la vez.

- `text_report` (antes `reply_report`): `reply_id` pasa a opcional; nuevo `review_id` (opcional, se borra con la valoración).
  Únicos también por (valoración, cuenta) y (valoración, correo).
- `text_decision` (antes `reply_decision`): `target` (`reply` o `review`), `target_id`, `outcome` (añade `comment_hidden` y
  `withdrawn`), `cause` y `rating` (solo en valoraciones).
- `review`: `comment_hidden_at`, `withdrawn_at`.

## Contratos (solo añadidos)

- En la ficha y en la reserva, cada valoración gana `id` y `commentHidden`. En la reserva, la propia gana `withdrawn`.
  La reserva gana también `waiting`: dice si aún se espera la valoración de la otra parte, para no prometer una retirada.
- `POST /v1/reviews/{id}/reports` con `{ reason, details, name?, email? }`. 204, 404, 409, 422 y 429, como en la 016.
- `GET /v1/admin/review-reports` y `GET /v1/admin/review-reports/{reviewId}`: cola y ficha. La ficha trae la respuesta, los datos
  de la reserva (fechas, si se pagó, si hubo disputa), si denuncia la persona valorada, y la nota con y sin esa valoración.
  También `options`, las medidas que puede tomar quien la mira, y `conflict`, si le toca a otra persona.
- `PUT /v1/admin/reviews/{id}/decision` con `{ outcome, reason, cause? }`. 204, 403, 404, 409 y 422.
- `GET /v1/me/export`: `reviewReports`, y en cada valoración propia si está oculta o retirada.

## Pruebas

- **Dominio:** motivos y detalle, causa obligatoria, conflicto de interés, qué se puede decidir en cada estado.
- **API de extremo a extremo:** la retirada desaparece de la ficha, la media, el orden de la búsqueda, la reserva y la descarga de la
  otra parte; el comentario oculto no sale en ninguna respuesta de la API salvo a su autor y al equipo; el doble ciego no
  cambia; las denuncias de respuestas que ya había sobreviven a la migración.
- **Navegador:** denunciar, ocultar y retirar en móvil y escritorio, con la auditoría de accesibilidad.

## Riesgos

- **Que el comentario oculto se escape por alguna vía** (buscadores, descarga, correos). Una prueba busca el texto en todas las
  respuestas públicas.
- **Que la migración pierda el bloqueo de las decisiones** al cambiar el nombre. Se prueba que siguen sin poder editarse.
- **Avalancha de denuncias de críticas ciertas.** Lo frenan D8, una denuncia por persona y el límite por dirección de red.
- **Datos de buscadores:** la nota que leen sale de la misma media, así que cambia sola; puede tardar lo que tarden en volver.
