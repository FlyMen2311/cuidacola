# Spec 044: Correos que se entienden

Estado: **aprobada el 2026-12-23** por el product owner, con su plan.
Depende de la 006 (reservas), la 008b (plazo para pagar) y la 043 (antes de responder).

## Qué y para qué

El 2026-12-23 se leyeron los correos de una reserva. El que recibe el cuidador dice «Tienes una solicitud de reserva del 11/02/2027 al
12/02/2027»: no dice quién la pide, para qué servicio, cuánto cobrará ni hasta cuándo puede responder. Con dos reservas, no se sabe de
cuál habla cada correo. Y cuando el dueño paga, el cuidador no recibe nada, aunque la app le pide que no empiece hasta entonces.

## Historias

### 1. Saber de qué reserva habla (P1)

- **Dado** cualquier correo de una reserva, **cuando** lo leo, **entonces** dice con quién es, qué servicio y qué días, con el día de la
  semana. Un solo día se escribe una vez.

### 2. El cuidador sabe qué le piden y que ya está pagado (P1)

- **Dado** que me piden una reserva, **entonces** el correo dice cuánto recibiré, ya sin la comisión, y hasta qué día puedo responder.
- **Dado** que el dueño paga, **entonces** recibo un correo: la reserva está confirmada.

### 3. El dueño sabe cuánto y hasta cuándo (P2)

- **Dado** que me aceptan, **entonces** el correo dice cuánto pagar y hasta qué día y hora.

## Requisitos

- FR-001 De la otra persona solo va el nombre de pila, el mismo que ya se ve en la app. Nunca apellidos, teléfono, correo ni dirección.
- FR-002 Lo que escriben las personas (mensajes, notas de la mascota, valoraciones) sigue sin salir en los correos.
- FR-003 Las cifras son las que ya calcula la API para esa reserva.
- FR-004 El correo de confirmación sale una sola vez por reserva, aunque el aviso del pago llegue repetido.
- FR-005 Si un correo falla, la reserva y el pago siguen igual, como hoy.

## Fuera

- Avisar de una solicitud que caduca sin respuesta: necesita guardar qué se ha avisado. Queda para otra spec.
- Correos con diseño e imágenes, los de la cuenta y los del equipo.
