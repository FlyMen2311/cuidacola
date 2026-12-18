# Tareas de la spec 022: Libro mayor del dinero

Una PR por tarea, en este orden, con `pnpm check` en verde y las pruebas escritas antes del código (principio IV).
Las decisiones (D1–D8) están en `plan.md`. Rutas relativas a `apps/api/`.

## Base (bloquea todo lo demás)

- [x] T001 La tabla `ledger_entry` en `src/database/schema.ts` y su migración en `drizzle/` (D2): columnas, `CHECK` del importe y
      la divisa, índices únicos de D4, disparadores de solo inserción como la 0016 (D3) y los asientos de apertura (D7). Con
      `test/ledger-migration.e2e.spec.ts` (como `gallery-migration.e2e.spec.ts`): pagos en cada estado antes de migrar; después, la
      tabla `payment` sigue igual, cada pago no pendiente tiene sus asientos `opening` y suman lo que dice, y los pendientes no tienen
      ninguno. (FR-001, FR-002, FR-006, FR-007, FR-008)
- [x] T002 [P] La regla de los asientos en `src/modules/payments/domain/ledger.ts`, con `ledger.spec.ts` antes: qué asientos da cada
      camino de la tabla de D5, sin los de cero, y que siempre suman lo retenido (incluida la comisión redondeada). (FR-001, FR-002)

## Historia 1: Cada movimiento queda escrito (P1)

Prueba independiente: recorrer cada camino del dinero contra Postgres real y contar sus asientos.

- [x] T003 [US1] `PaymentRepository` (`src/modules/payments/application/payment-repository.port.ts`) y
      `DrizzlePaymentRepository` (`src/modules/payments/adapters/drizzle-payment-repository.ts`): `add` con `held`, `confirm` y
      `close` escriben sus asientos en la misma transacción (D5), con `ON CONFLICT DO NOTHING` (D4). Pruebas en
      `test/payment.e2e.spec.ts`: pagar, entregar al terminar el plazo y cancelar con cada política; repetir el barrido no duplica.
      (FR-003, FR-005; historia 1, aceptación 1, 2, 3 y 6)
- [x] T004 [US1] Disputas: `moveMoney` en `src/modules/disputes/adapters/drizzle-dispute-repository.ts` escribe los asientos con
      `decision_id` en su transacción, para la primera decisión, la revisión y el cierre al pasar el plazo, que busca la decisión
      de la primera ronda (D5; la excepción del principio III del plan). Pruebas en `test/dispute.e2e.spec.ts` para cada
      decisión. (FR-003; historia 1, aceptación 4)
- [x] T005 [US1] Pagos devueltos sin cambiar la reserva (D5): `abandon` escribe los asientos `late` en su transacción, antes de
      devolver; `returned(...)` en el puerto y el adaptador, y `Payments.notified`
      (`src/modules/payments/application/payments.ts`) lo llama tras devolver un pago duplicado. Pruebas en
      `test/payment-gateway.e2e.spec.ts`: pagar dos veces, pagar tarde con las fechas ocupadas (también si la devolución falla la
      primera vez: la causa sigue siendo `late`), y el mismo aviso dos veces deja los mismos asientos.
      (FR-004, FR-005; historia 1, aceptación 5 y 6)

## Historia 2: Lo escrito no se cambia (P1)

Prueba independiente: intentar cambiar, borrar y vaciar el libro con el usuario de la API.

- [x] T006 [US2] `test/ledger.e2e.spec.ts`: `UPDATE`, `DELETE` y `TRUNCATE` sobre `ledger_entry` fallan con `append-only`; una
      corrección que cita a otro asiento se escribe y el primero sigue; borrar una cuenta con reservas pagadas deja sus asientos
      intactos y sin datos personales. (FR-006, FR-007; historia 2, aceptación 1, 2 y 3)

## Historia 3: Lo que debe cuadrar cuadra (P2)

Prueba independiente: descuadrar un pago a propósito y ver el aviso.

- [x] T007 [US3] La comprobación diaria (D6): la consulta en el adaptador de pagos, el caso de uso en
      `src/modules/payments/application/ledger-check.ts` con su prueba unitaria antes, y la vuelta diaria a las cinco en Madrid en
      `src/modules/payments/payments.module.ts`, como la de `MediaModule`. Prueba de integración: todos los caminos de T003–T005
      dan cero avisos; un asiento de corrección que descuadra da uno, con la reserva y la diferencia y sin datos personales.
      (FR-009; historia 3, aceptación 1 y 2)

## Cierre

- [x] T008 Revisión de seguridad (puerta de calidad para el dinero): buscar todo `update(payment)`, `delete(payment)` y llamada a la
      pasarela del código y comprobar que cada movimiento escribe su asiento; que el registro no lleva datos personales; y que ningún
      usuario de la base de datos tiene permiso para saltarse los disparadores sin una migración. Resultado escrito en esta tarea.

      **Resultado (2026-12-18).**

      1. **Cada movimiento escribe su asiento.** Hay seis escrituras en `payment` y todas pasan por el libro o no mueven dinero:
         `add` y `confirm` escriben `held`; `close` y `moveMoney` (disputas) escriben el reparto; `retarget` solo cambia la página
         de pago de un pago pendiente; `abandon` solo borra pagos pendientes y, si es un pago tardío, escribe `late`. Las llamadas a
         la pasarela que mueven dinero son ocho: las dos de `settle` y las cuatro de disputas (devolver y pagar, al decidir y al
         cerrar) van seguidas del cierre que escribe; las dos de `notified` escriben `late` antes o `duplicate` después. `collect` no mueve dinero hasta que la pasarela avisa.
      2. **Sin datos personales.** Los asientos llevan reserva, tipo, importe, divisa, referencia de la pasarela, causa y decisión
         (lo prueba `ledger.e2e.spec.ts`). El aviso diario lleva la reserva, la referencia del cobro y los céntimos.
      3. **Saltarse los disparadores: hoy se puede.** En `compose.yaml` la API entra en PostgreSQL con `POSTGRES_USER`, que en la
         imagen oficial es superusuario y dueño de las tablas; en producción, igual si se usa la misma cuenta. Con esa cuenta, `ALTER TABLE ledger_entry DISABLE TRIGGER …` o
         `SET session_replication_role = replica` quitan la protección sin migración. Afecta igual a las demás tablas de solo
         inserción (`dispute_decision`, `report_decision`, `appeal_decision`, `text_decision`). El código no lo hace y las
         consultas van con parámetros, así que hace falta tomar la API o la contraseña. **Propuesta** para la 012 (antes de abrir): dos cuentas, una
         dueña que solo usan las migraciones y otra para la API sin superusuario, sin ser dueña y sin `UPDATE`, `DELETE` ni
         `TRUNCATE` en las tablas de solo inserción. Decide el product owner.
      4. **Borrar una reserva con dinero retenido se lleva su pago** (`payment` cuelga de `booking` con `ON DELETE CASCADE`) y deja
         el asiento `held` solo. Ningún camino de la API lo hace (al borrar una cuenta, esas reservas se conservan, 002) y la
         comprobación diaria lo avisa. **Propuesta:** cambiar esa clave a `ON DELETE RESTRICT` en otra tarea; pide enmendar la
         prueba de `dispute.e2e.spec.ts` que borra una reserva a mano.
      5. **Fuera del libro**, ya previsto en la spec: devoluciones hechas a mano en el panel de Stripe y contracargos. No pasan por la
         API, así que ni se escriben ni la comprobación diaria los ve; los cubrirá comparar con los informes de Stripe (008b).
      6. **Ya escrito en el plan:** en un pago tardío el libro se adelanta a la devolución; si la pasarela fallara para siempre, el
         libro diría devuelto algo que no lo está. Cada fallo queda en el registro de errores y Stripe reintenta el aviso días.
- [x] T010 Un pago sujeta su reserva (D9, enmienda): migración que cambia la clave de `payment.booking_id` a `ON DELETE RESTRICT`,
      y `schema.ts`. Pruebas: la de migración comprueba que borrar a mano una reserva con pago se rechaza y que una sin pago se
      sigue borrando; `dispute.e2e.spec.ts` espera el rechazo y vuelve a exigir que todo cuadre; borrar una cuenta con reservas
      pagadas sigue funcionando. (FR-011; historia 2, aceptación 4)
- [x] T009 Documentación: el libro en `docs/arquitectura.md` (dinero), cómo leer el aviso de descuadre en `docs/produccion.md`,
      la 022 en `docs/roadmap.md` y `HANDOFF.md` sin el incumplimiento del principio II.

## Dependencias y orden

- T001 y T002 primero; T002 puede ir a la vez que T001.
- Historia 1: T003 antes que T004 y T005 (comparten el adaptador y el puerto). T004 y T005 pueden ir a la vez.
- Historia 2 (T006) solo necesita T001; Historia 3 (T007) necesita toda la historia 1 para que sus pruebas den cero.
- T008 y T009 al final. T010 nace de T008 y va antes que T009, que documenta todo.

**Lo mínimo que ya sirve:** T001–T003. Con eso el libro existe, no se puede cambiar y recoge los caminos normales del dinero.
