# Plan de la spec 008b: Pagos con Stripe (sandbox)

Estado: **aprobado el 2026-12-19** por el product owner, con lo que propone al final.
Es un plan **retrospectivo**: la spec se hizo sin plan el 2026-12-11 y
este documento describe, leído del código el 2026-12-19, cómo se construyó y dónde cumple o no la constitución. No cambia nada.

## Decisiones

**D1. Dos adaptadores de Stripe detrás de los puertos que ya había.** El cobro es `stripe-payment-gateway.ts`, detrás del
`PaymentGateway` de la 008. El alta del cuidador es un módulo nuevo, `payouts`, con su puerto `PayoutGateway`, un adaptador simulado y
otro de Stripe (cuentas Express de la API v2). Sin claves de Stripe, la API usa los simulados (FR-007).

**D2. Cargos y transferencias separados.** El dueño paga a la cuenta de la plataforma con Checkout alojado por Stripe (FR-002: la app
no ve tarjetas); cuando toca, una transferencia lleva al cuidador su parte. Así el dinero queda retenido en la plataforma hasta la
entrega.

**D3. No pagar ni devolver dos veces** (FR-003, FR-004), en tres capas:

- cada cambio del pago solo se aplica si su estado es el esperado (pendiente → retenido, retenido → cerrado);
- antes de transferir o devolver, el adaptador mira lo que Stripe ya hizo para esa reserva y solo hace lo que falta;
- cada llamada lleva una clave de idempotencia que incluye lo ya pagado y lo que falta.

La confirmación llega de dos formas: al volver el dueño, la API consulta la sesión a Stripe; y por webhook firmado (`constructEvent`;
si la firma no vale, se ignora). Las dos pasan por la misma confirmación condicional.

**D4. El plazo para pagar** (historia 4, FR-010): se guarda cuándo aceptó el cuidador; el plazo son 24 h o hasta el día de inicio. Un
barrido manda el recordatorio a mitad de plazo y caduca las reservas que no se pagaron, que dejan libres sus fechas.

**D5. La entrega espera a que pase el plazo de reclamar**: al empezar el tercer día después del último de la reserva (`CLAIM_DAYS = 2`,
en días de Madrid), unas 48 h después de que acabe. Es el margen que después usó la 010 para abrir disputas.

**D6. Lo que llega tarde o dos veces se devuelve solo** (historia 2.5 y 4.5): un cobro de una reserva cancelada o sin sitio, o un
segundo cobro de la misma reserva, se devuelve entero. Desde la 022 queda escrito en el libro mayor.

**D7. Cuentas** (FR-005, FR-006): un cuidador sin cobros activos no puede aceptar; no se puede borrar una cuenta con dinero retenido
(`MONEY_HELD`); al borrar la de un cuidador se cierra su cuenta de Stripe.

## Cómo cumple la constitución

- **I. La spec va primero:** aprobada el 2026-12-11, con la historia 4 aprobada el 2026-12-13. Sin plan hasta este.
- **II. Dinero exacto y solo inserción:** céntimos enteros; los movimientos se escriben en el libro mayor desde la 022.
- **III. Hexagonal:** sí (D1).
- **IV. Probar lo que puede hacer daño:** con un Stripe falso, en `test/payment-gateway.e2e.spec.ts` (webhook, duplicados, tardíos,
  devolución que falla), `test/payment-deadline.e2e.spec.ts` (plazo, recordatorio, caducidad) y `test/payout.e2e.spec.ts` (alta y
  bloqueo de aceptar). Recorrido manual en el sandbox con la CLI de Stripe (T008).
- **VII. Privacidad:** solo identificadores de Stripe; ni tarjetas, ni IBAN, ni documentos.

## Huecos encontrados al escribir este plan

- **Los eventos de Stripe no se guardan.** FR-003 dice «cada evento se guarda y se procesa una sola vez». Se procesa una sola vez
  (D3), pero ninguna tabla guarda los eventos. Para investigar un problema hay que mirar el panel de Stripe. Propongo cambiar la
  regla para que diga lo que hace el código, o guardar los eventos en una tarea nueva si quieres ese historial.
- **No existe el estado «fallido».** FR-003 lo lista, pero una tarjeta rechazada deja el pago pendiente y, si no se reintenta, la
  sesión caduca y el pago pendiente se borra. Los estados reales son pendiente, retenido, entregado, devuelto y devuelto en parte (de
  la 010).
- **La página de pago caduca a los 30 minutos, no a las 24 h** (historia 2.4). Es el mínimo de Stripe y se eligió para que un pago no
  se quede «en curso» todo un día; el dueño puede empezar otro en cuanto caduca. La spec no se actualizó.

Si se aprueba, propongo corregir estas tres frases de la spec en una PR de documentos.
