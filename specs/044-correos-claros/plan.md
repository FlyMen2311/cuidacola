# Plan 044: Correos que se entienden

Estado: **aprobado el 2026-12-23** por el product owner.

## Decisiones

- **D1. Todo en `MailBookingNotifier`** (`bookings/adapters`). El dominio, la API pública y la base de datos no cambian.
- **D2. Una frase común** abre cada correo: «Paseos con Nora, lunes, 28 de diciembre.». El nombre se lee al enviar.
- **D3. Asuntos con nombre:** «Nora te pide una reserva», «Vera ha aceptado tu reserva». Es lo que se ve sin abrir el correo.
- **D4. Aviso nuevo `confirmed`:** lo llama quien ya marca el pago como retenido, y solo cuando el estado cambia.
- **D5. El plazo de pago** es el que ya calcula `payDeadline`, en hora de Madrid.

## Constitución

- I: el módulo de pagos avisa por un puerto, sin conocer el correo. II: no toca el libro mayor ni calcula dinero.
- VII: solo el nombre de pila; nada de lo que escriben las personas.

## Pruebas

- Primero, unitarias de cada correo: texto completo, un día y varios, y que no aparecen apellidos, mensaje ni notas.
- De integración: pagar manda un correo al cuidador, y el aviso de pago repetido no manda otro.
