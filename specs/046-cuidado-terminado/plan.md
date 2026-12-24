# Plan 046: Cuando termina el cuidado

Estado: **aprobado el 2026-12-24** por el product owner.

## Decisiones

- **D1. Invitar a valorar** va en el repaso de reservas (`sweep`), a partir de las 10:00 en Madrid del día siguiente al último.
- **D2. Una columna nueva en `booking`, `care_over_sent_at`,** se marca al enviarlo, como los demás avisos.
- **D3. El dinero:** avisa quien cierra el pago. `PaymentRepository.close` ya dice si lo cerró esta llamada, así que sale una vez sin
  guardar nada.
- **D4. Los textos,** en `booking-mails.ts`: «¿Qué tal con Nora?» y «Te hemos enviado 8,07 €».
- **D5. Los plazos** salen de `REVIEW_WINDOW_DAYS` y `CLAIM_DAYS`: el correo no los repite a mano.

## Constitución

- I: reglas en el dominio y correo en su adaptador. II: no cambia ningún movimiento de dinero ni el libro mayor; un correo que falla
  no deshace la entrega.
- VII: la fecha nueva se borra con la reserva y no sale en la API.

## Pruebas

- Primero, unitarias de los textos de cada parte.
- De integración: dos repasos seguidos, antes de las 10:00, sin pagar, con disputa, ya valorada, cuidado antiguo, entrega completa y
  entrega de una parte tras cancelar.
