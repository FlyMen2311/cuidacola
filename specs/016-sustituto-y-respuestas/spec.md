# Spec 016: Sustituto al cancelar y respuesta a valoraciones

Estado: **aprobada el 2026-12-13** por el product owner, con las tres decisiones de más abajo. Antes de implementar
hacen falta `plan.md` y `tasks.md`.
**Ampliación A** (denunciar y ocultar respuestas): **aprobada y hecha el 2026-12-16**. Está al final.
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

## Decisiones del product owner (2026-12-13)

- **Diferencia de precio:** la paga el dueño, que la ve antes de enviar la solicitud (FR-005). Cuidacola no la cubre.
- **Moderación:** las respuestas se publican al instante y se revisan solo si alguien las denuncia (FR-006).
- **Quién responde:** los dos lados, con las mismas reglas (FR-006).

## Fuera de alcance

Asignar un sustituto sin que el dueño lo pida, cubrir diferencias de precio con dinero de Cuidacola, sustitutos
cuando cancela el dueño, editar o borrar una respuesta, fotos en las respuestas, y cualquier cambio de
comisiones o de la política de cancelación (010).

# Ampliación A: denunciar y ocultar respuestas

Estado: **aprobada el 2026-12-16** por el product owner, con las tres decisiones de más abajo.

## Qué falta y por qué

La historia 2.3 promete que una respuesta inadecuada se puede denunciar y que el equipo la decide. Antes de esta ampliación no se cumplía:

1. **Solo pueden denunciar las dos partes**, y lo que denuncian es la reserva entera (011 FR-001). Quien lee la ficha
   pública no puede. Además, quien ya denunció esa reserva no puede denunciar después la respuesta.
2. **Ocultar no tiene pantalla ni deja rastro.** No se guarda quién ocultó la respuesta ni por qué, y a su autor no se
   le dice nada. Es justo la queja «bloqueos sin explicación» que prometemos resolver (`docs/competencia.md`).

**La ley también cuenta.** El reglamento europeo de servicios digitales (UE 2022/2065) pide a quien aloja textos de otros que
**cualquier persona** pueda avisar de un contenido ilegal de forma fácil, que se le confirme el aviso y la decisión
(artículo 16), y que el autor reciba el motivo y cómo recurrir (artículo 17). La exención para empresas pequeñas
(artículo 19) es de otra sección y no parece cubrir estos dos. Lo confirma la revisión legal de la 012.

**Competencia.** Rover deja responder a las valoraciones y retira una respuesta si incumple sus normas y alguien la
denuncia. No hemos encontrado que explique el motivo ni en qué plazo. De Gudog no hay una política publicada que hayamos
podido localizar.

## Historias

### 3. Denunciar una respuesta (P1)

1. **Dada** una respuesta que veo en una ficha pública, **cuando** pulso «Denunciar» y elijo un motivo, **entonces** queda
   registrada y se me confirma en pantalla y por correo, sin salir de la ficha.
2. **Dado** que no he entrado con una cuenta, **entonces** puedo denunciar igual, dejando mi nombre y mi correo.
3. **Dada** una respuesta que veo en mi reserva, **entonces** puedo denunciarla aunque ya hubiera denunciado la reserva.
4. **Dado** que ya denuncié esa respuesta con mi cuenta, **entonces** se me dice que ya la estamos revisando y no se duplica.
5. **Dada** una decisión del equipo, **entonces** recibo un correo que dice si se ha ocultado o se mantiene, y por qué.

### 4. Decidir sobre una respuesta denunciada (P1)

1. **Dado** que soy del equipo, **cuando** abro el panel, **entonces** veo las respuestas denunciadas, la más antigua
   primero, con las que pasan de 48 horas destacadas.
2. **Dada** una de ellas, **entonces** veo la respuesta, la valoración que contesta y todas sus denuncias, y elijo
   **ocultar** o **mantener** con un motivo escrito. Una decisión cierra todas sus denuncias abiertas.
3. **Dado** que se oculta, **entonces** deja de verse en todas partes, la valoración y la nota no cambian, y su autor
   recibe un correo con el motivo y cómo pedir que se revise.
4. **Dada** una respuesta ocultada por error, **entonces** otro administrador puede volver a mostrarla, con su motivo.

## Reglas

- FR-010 Puede denunciar cualquier persona que pueda ver la respuesta, menos su autor. Es una excepción a la 011 FR-001:
  aquí se denuncia **un texto publicado**, no a una persona, y por eso no hace falta haber tratado con ella.
- FR-011 Motivos: ofensivo o amenazante, datos personales, publicidad o estafa, otro. Detalle de hasta 1000 caracteres,
  opcional salvo en «otro».
- FR-012 Una denuncia por persona y respuesta. Sin cuenta cuenta el correo, y hay un límite de envíos por dirección de red.
- FR-013 **Nada se oculta solo**, por muchas denuncias que haya. Estas denuncias tampoco suman para la prioridad de la 011:
  así un grupo no puede perjudicar a alguien denunciando en masa.
- FR-014 Toda decisión lleva motivo de al menos 20 caracteres y queda registrada con quién y cuándo. El registro no se edita
  ni se borra, como el de la 011.
- FR-015 El autor nunca sabe quién denunció. Por eso, al denunciar **sin cuenta** se contesta siempre lo mismo, aunque ese
  correo ya la hubiera denunciado: si no, el autor podría probar correos hasta dar con quien fue. Si la respuesta se mantiene, no se le avisa de que hubo
  una denuncia. Y si el correo que se deja es el del propio autor, no se guarda ni se envía nada: le avisaría de la denuncia.
  Los correos a quien denuncia no repiten la respuesta, el nombre ni el detalle, porque sin cuenta cualquiera puede poner el
  correo de otra persona. Si la respuesta vuelve a verse, se avisa también a quienes la denunciaron.
- FR-016 No decide quien escribió la respuesta o la valoración que contesta. Volver a mostrarla lo decide un administrador
  distinto del que la ocultó.
- FR-017 Las denuncias hechas con cuenta salen en los datos de esa persona y se borran con ella. El nombre y el correo de quien
  denuncia sin cuenta se borran 6 meses después de la decisión (plazo a confirmar en la revisión legal).
- FR-018 No se puede ocultar una respuesta sin motivo por ninguna otra vía: la acción actual, que no lo pide, desaparece.

## Cómo se mide

- Denunciar cuesta **3 toques o menos** con cuenta (denunciar, motivo, enviar).
- El **100 %** de las respuestas ocultadas tiene motivo, responsable y correo a su autor.
- Toda denuncia se decide en **48 horas**; las que pasan de ahí se ven en el panel.

## Decisiones del product owner (2026-12-16)

- **Denunciar sin cuenta:** sí, dejando nombre y correo (FR-010, FR-012).
- **Recurso del autor:** responde al correo de la decisión y otro administrador puede volver a mostrar la respuesta (FR-016). Sin
  pantalla propia. Exige un buzón que alguien lea (cuenta de correo, 012).
- **Comentarios de las valoraciones:** van en una spec aparte, antes de lanzar, porque hay que decidir qué pasa con la nota.

## Fuera de alcance de la ampliación

Denunciar valoraciones, perfiles o fotos (las valoraciones, en su propia spec), filtros automáticos de palabras, sancionar a la persona desde aquí
(para eso está la denuncia de la 011) y editar el texto de una respuesta.
