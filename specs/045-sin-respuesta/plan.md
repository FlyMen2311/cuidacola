# Plan 045: Que una solicitud no se quede sin respuesta

Estado: **aprobado el 2026-12-24** por el product owner.

## Decisiones

- **D1. El mismo repaso de cada 5 minutos** que ya avisa de los pagos (`sweepPayments`, que pasa a llamarse `sweep`).
- **D2. Una columna nueva, `answer_reminder_sent_at`.** No sirve la del recordatorio de pago: la misma reserva puede necesitar los dos.
- **D3. La caducidad usa `lapse_notice_sent_at`,** que ya existe: una reserva solo caduca una vez, sin respuesta o sin pago.
- **D4. Las 12 horas** son las del recordatorio de pago. Quien pide para el mismo día con menos margen no lo provoca.
- **D5. Dos textos nuevos en `booking-mails.ts`:** «Nora sigue esperando tu respuesta» y «Tu solicitud ha caducado sin respuesta».

## Constitución

- I: la regla va en el dominio de reservas y el correo en su adaptador. II: no toca dinero.
- VII: la fecha nueva se borra con la reserva y no sale en la API.

## Pruebas

- Primero, unitarias de los dos textos.
- De integración: antes y después de las 12 horas, dos repasos seguidos, respondida, cancelada y caducada hace una semana.
