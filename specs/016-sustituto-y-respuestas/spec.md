# Spec 016: Sustituto al cancelar y respuesta a valoraciones
Estado: **borrador** (2026-12-13), pendiente de aprobar por el product owner. Antes de implementar hacen falta
`plan.md` y `tasks.md` aprobados. Tres preguntas abiertas al final.
Depende de la 006 (reservas), 008 (pagos), 009 (valoraciones), 010 (cancelaciones) y 011 (denuncias), todas hechas.

## Qué y para qué
Dos quejas de los usuarios de la competencia (`docs/competencia.md`) que hoy no resolvemos del todo:
1. **«Cancelaciones de última hora».** Hoy, si el cuidador cancela, el dueño recupera todo y recibe un aviso con
   un enlace para buscar a otra persona (010, historia 3.2), pero esa búsqueda no sabe de fechas. El dueño se
   queda solo, a veces a días del viaje.
2. **«Reseñas que no se pueden rebatir».** Hoy una valoración no admite réplica (009 lo dejó fuera de alcance).

Esta spec **no cambia comisiones, plazos de pago ni devoluciones**: lo que se devuelve al cancelar sigue siendo
lo de la 010.

## Historias
### 1. Encontrar sustituto cuando cancela el cuidador (P1)
1. **Dada** una reserva aceptada que el cuidador cancela, **entonces** el dueño recibe el aviso de siempre y,
   dentro de él, una lista de cuidadores que **pueden cubrir las mismas fechas, el mismo servicio y la misma
   mascota** (especie y tamaño), ordenada como la búsqueda («recomendados» por defecto).
2. **Dada** esa lista, **cuando** el dueño elige a uno, **entonces** se abre la solicitud de reserva con el
   servicio, las fechas y las mascotas ya rellenados; el dueño solo revisa y envía.
3. **Dado** que el sustituto cobra distinto que el cuidador que canceló, **entonces** se ve el precio total
   nuevo y la diferencia con el anterior **antes** de enviar.
4. **Dado** que no queda nadie disponible, **entonces** se dice claro («Ahora mismo no hay nadie libre esas
   fechas») y se ofrece ampliar la zona o ajustar fechas.
### 2. Responder a una valoración (P2)
1. **Dada** una valoración **ya visible** sobre mí (009 FR-003), **cuando** quiero responder, **entonces** puedo
   escribir una única respuesta pública, dentro del plazo, que se muestra bajo esa valoración.
2. **Dada** una respuesta enviada, **entonces** no se puede editar ni borrar (como la valoración: 009 historia 1.1).
3. **Dada** una respuesta que otra persona considera inadecuada, **entonces** puede denunciarla con el mismo
   flujo de la 011 y la decide la misma persona del equipo.
4. **Dado** que miro la ficha de un cuidador, **entonces** veo cada valoración con su respuesta debajo, si la hay.

## Reglas
- FR-001 La lista de sustitutos solo aparece cuando **cancela el cuidador una reserva aceptada**. No aparece si
  cancela el dueño ni si la solicitud no llegó a aceptarse.
- FR-002 Un sustituto «puede cubrir» si en esas fechas tiene el servicio activo, está disponible (los mismos días
  que usa la búsqueda y la reserva), le caben las mascotas y no tiene otra reserva aceptada que lo impida.
- FR-003 Se excluyen: el cuidador que canceló, quien tenga sanción activa o esté bloqueado por el dueño o por la
  otra parte, y cuentas deshabilitadas. Se aplica lo que ya aplica la búsqueda.
- FR-004 El dueño **decide y envía**: nadie recibe una solicitud sin que el dueño la mande. La reserva nueva
  sigue el flujo normal (solicitud, aceptación, pago en el plazo de la 008).
- FR-005 El importe devuelto por la cancelación y el cobro de la reserva nueva son dos operaciones separadas:
  esta spec no mueve dinero ni cambia la comisión (15 %).
- FR-006 Responder: solo la persona **valorada** puede responder a esa valoración. Una respuesta por valoración,
  hasta 1000 caracteres, y solo desde que la valoración es visible y hasta 14 días después.
- FR-007 Las respuestas se borran con la cuenta de quien las escribe y salen en sus datos (como 009 FR-006).
- FR-008 Una respuesta no cambia la nota ni el orden de la búsqueda.
- FR-009 Quien escribió la valoración recibe un aviso cuando le responden.

## Cómo se mide
- Con un cuidador que cancela, el dueño llega de la notificación a una solicitud nueva en **3 toques o menos**.
- El **100 %** de los sustitutos mostrados cumple FR-002 y FR-003 (prueba con datos de ejemplo).
- **Toda denuncia** de una respuesta tiene decisión y motivo en 48 h (igual que 009/011).
- Al menos **la mitad** de las valoraciones de 1 a 3 estrellas recibe una respuesta en los primeros 14 días
  (se mira un mes después de lanzar; no bloquea la entrega).

## Preguntas abiertas
- **[NEEDS CLARIFICATION: P1]** Si el sustituto cuesta **más** que el cuidador que canceló, ¿quién paga la
  diferencia? Por defecto: el dueño, viéndola antes de enviar. Alternativa: Cuidacola la cubre (es dinero propio
  y choca con la constitución II si lo custodiamos; habría que valorarlo aparte).
- **[NEEDS CLARIFICATION: P2]** ¿Las respuestas se publican **al instante** y se moderan solo si alguien
  denuncia, o pasan antes por revisión del equipo? Por defecto: al instante.
- **[NEEDS CLARIFICATION: P3]** ¿Pueden responder los **dos lados** (el cuidador a la valoración del dueño y el
  dueño a la del cuidador) o solo el cuidador? Por defecto: los dos, con las mismas reglas.

## Fuera de alcance
Asignar un sustituto sin que el dueño lo pida, cubrir diferencias de precio con dinero de Cuidacola, sustitutos
cuando cancela el dueño, editar o borrar una respuesta, fotos en las respuestas, y cualquier cambio de
comisiones o de la política de cancelación (010).
