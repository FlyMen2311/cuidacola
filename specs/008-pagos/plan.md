# Plan de la spec 008: Pagos retenidos

Estado: **aprobado el 2026-12-19** por el product owner, con lo que propone al final.
Es un plan **retrospectivo**: la spec se hizo sin plan el 2026-12-11 y
este documento describe, leído del código el 2026-12-19, cómo se construyó y dónde cumple o no la constitución. No cambia nada.

## Decisiones

**D1. Un módulo hexagonal `payments` con la pasarela detrás de un puerto.** `domain/payment.ts` guarda las reglas: la comisión del 15 %
redondeada al céntimo, con el resto para el cuidador (`split`), y cuándo está vencido un pago. `application/payments.ts` paga, confirma
y liquida. La pasarela es un puerto (`PaymentGateway`) con un adaptador simulado (`simulated-payment-gateway.ts`); la 008b añadió el
de Stripe sin tocar el resto, como prometía la spec.

**D2. Un pago por reserva, en su propia tabla.** `payment` guarda el importe fijado al pagar (FR-003), el estado, lo devuelto, la
comisión, lo del cuidador y la referencia de la pasarela. Pagar dos veces la misma reserva lo impide la clave primaria (historia 1.2).

**D3. Liquidar es un barrido que se repite** (FR-004): cada 5 minutos y al consultar una reserva, `settle` busca pagos retenidos de
reservas terminadas o canceladas y los cierra. El cambio de estado solo se aplica si el pago sigue retenido, así que repetirlo no paga ni
devuelve dos veces.

**D4. La API dice si la pasarela es simulada** (FR-006) y la app enseña que no se cobra dinero real.

## Lo que cambió después

Casi todo lo que la 008 dejó fijado cambió con specs posteriores, y este plan no lo repite:

- **008b**: Stripe de verdad (en pruebas), el alta del cuidador, el plazo para pagar, la entrega 2 días después de terminar en vez de
  al momento (FR-005 de esta spec ya no vale tal cual).
- **010**: las cancelaciones devuelven según los días que faltan, no siempre todo (historia 3), y las disputas reparten el dinero.
- **022**: cada movimiento queda escrito en el libro mayor `ledger_entry`.

## Cómo cumple la constitución

- **I. La spec va primero:** aprobada por la autorización general del 2026-12-11, que la constitución actual ya no admite, y sin plan
  hasta este.
- **II. Dinero exacto y solo inserción:** importes en céntimos enteros; la comisión redondea y el cuidador recibe el resto, así que
  no se pierde ni un céntimo. El registro de solo inserción llegó con la 022.
- **III. Hexagonal:** sí (D1).
- **IV. Probar lo que puede hacer daño:** reglas en `domain/payment.spec.ts`; integración en `test/payment.e2e.spec.ts` (pagar,
  entregar, devolver, cerrar a la vez, cada política de cancelación); recorrido de navegador.

## Huecos encontrados al escribir este plan

Ninguno propio: lo que la spec pedía está hecho, y lo que cambió está en las specs que lo cambiaron.
