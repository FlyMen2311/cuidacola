# Plan de la spec 010: Cancelaciones y disputas

Estado: **aprobado el 2026-12-19** por el product owner, con lo que propone al final.
Es un plan **retrospectivo**: la spec se aprobó el 2026-12-12 sin plan, y
este documento describe, leído del código el 2026-12-19, cómo se construyó y dónde cumple o no la constitución. No cambia nada.

## Decisiones

**D1. La política es una función pura** (FR-001 a FR-003). `bookings/domain/cancellation.ts` (`refundFor`) dice cuánto se devuelve
según quién cancela y los días que faltan en Madrid: 100 % con 7 o más, 50 % de 2 a 6, 0 % con menos; el cuidador devuelve siempre el
100 %. Los tramos y la penalización (3 cancelaciones en 90 días) son constantes del dominio.

**D2. El importe se fija al cancelar y se comprueba con lo que vio la persona** (FR-004). La cancelación guarda quién, el día y lo que
se devuelve. La app manda el importe que enseñó; si ya no coincide (pasó la medianoche), la API responde `REFUND_CHANGED` y no cancela.

**D3. Un módulo hexagonal `disputes`.** `domain/dispute.ts` guarda los plazos (48 h para responder, 7 días para pedir revisión) y cuándo
se puede abrir: entre el fin de la reserva y la entrega (`CLAIM_DAYS`, FR-006). `application/disputes.ts` abre, responde, decide y
revisa; `adapters/` guarda, avisa por correo y sirve las fotos con enlaces que caducan (`evidence-links.ts`).

**D4. Abrir una disputa congela la entrega**: el barrido de pagos de la 008 no entrega el dinero de una reserva con disputa abierta.

**D5. Las decisiones no se editan** (FR-010). `dispute_decision` lleva triggers que rechazan cambiarla o borrarla (migración 0016).
Mover el dinero de una decisión es la única escritura del módulo `disputes` en la tabla `payment`; desde la 022 también escribe sus
asientos en el libro mayor.

**D6. La revisión la decide otra persona** (FR-011): la segunda decisión de otro administrador es definitiva; si la pide quien no ganó
y decide el mismo, la API responde `SAME_REVIEWER`. Sin revisión, la primera se aplica a los 7 días.

**D7. Panel solo para `admin`, solo en escritorio** (FR-012, FR-013): un guard comprueba el rol y la sesión reciente. El panel enseña
reserva, chat, pagos y versiones, sin correo, teléfono ni código postal.

## Lo que cambió en la construcción

- **FR-014 se desvió, y está escrito en T007**: en vez de borrar la cuenta y conservar la disputa, borrar una cuenta se rechaza
  (`MONEY_HELD`) mientras haya dinero retenido en alguna de sus reservas, y una disputa abierta siempre lo tiene.

## Cómo cumple la constitución

- **I. La spec va primero:** aprobada el 2026-12-12, sin plan hasta este.
- **II. Dinero:** céntimos enteros; las decisiones no se editan (D5) y, desde la 022, todo movimiento queda en el libro mayor.
- **III. Hexagonal:** sí (D1, D3).
- **IV. Probar lo que puede hacer daño:** reglas en `domain/cancellation.spec.ts` y `disputes/domain/dispute.spec.ts`; integración en
  `test/booking.e2e.spec.ts` (cancelaciones), `test/dispute.e2e.spec.ts`, `test/dispute-evidence.e2e.spec.ts` y
  `test/admin.e2e.spec.ts`. En el navegador: cancelar como dueño viendo antes lo que se devuelve y el cuidador que cancela
  (`e2e/tests/search.spec.js`), y contestar a una disputa (`e2e/tests/bookings.spec.js`). Ver «Huecos».
- **VII. Privacidad:** fotos privadas con enlace que caduca; el panel ve lo justo (D7).

## Huecos encontrados al escribir este plan

- **Faltan recorridos de navegador de dos historias P1** (principio IV):
  - **Reclamar** (historia 4): ninguna prueba abre una disputa desde la pantalla («Algo salió mal», «Abrir disputa»), sube una foto
    de prueba ni pide una revisión. Solo se prueba contestar.
  - **Resolver** (historia 5): ninguna prueba entra en el panel y decide una disputa.
  - T008 dice que se comprobaron en el navegador, pero a mano: no quedó ninguna prueba que lo repita.
- **Con un solo administrador, una revisión no se puede decidir.** La pide quien no ganó y solo puede decidirla otra persona: si no
  la hay, el dinero se queda retenido. La spec preguntaba quién más lo haría (decisión 3) y no consta la respuesta. Antes de abrir hace
  falta un segundo administrador, o decidir qué pasa si no lo hay.
- **El objetivo de servicio (FR-009: primera respuesta en 2 h, decisión en 5 días) no avisa a nadie.** El panel enseña el tiempo de
  cada plazo, pero si se pasa no llega ningún aviso. Es una tarea de operación más que de código.

Si se aprueba, propongo una tarea nueva (T009) con los dos recorridos de navegador, en móvil y escritorio, y anotar en la 012 el segundo
administrador.
