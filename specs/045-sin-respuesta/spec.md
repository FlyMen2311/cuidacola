# Spec 045: Que una solicitud no se quede sin respuesta

Estado: **aprobada el 2026-12-24** por el product owner, con su plan.
Depende de la 006 (reservas), la 043 (antes de responder) y la 044 (correos claros).

## Qué y para qué

Una solicitud que nadie responde caduca al terminar el día en que empieza. Hoy nadie avisa: el cuidador recibe un solo correo al
principio, y el dueño se entera si entra a mirar, cuando ya no tiene a nadie para ese día.

## Historias

### 1. El cuidador recibe un recordatorio (P1)

- **Dado** que me pidieron una reserva hace 12 horas y no he respondido, **entonces** recibo un correo, uno solo, con quién la pide,
  cuánto recibiré y hasta qué día puedo responder.

### 2. El dueño sabe que ha caducado (P1)

- **Dado** que mi solicitud caduca sin respuesta, **entonces** recibo un correo que lo dice, dice que no se me ha cobrado nada y lleva
  a buscar a otra persona con el mismo servicio y tipo de mascota.

## Requisitos

- FR-001 Cada correo sale una vez por reserva, aunque el repaso se repita o haya varios servidores.
- FR-002 Si la solicitud ya se respondió o se canceló, no sale ninguno.
- FR-003 Al publicar esto no salen correos de solicitudes antiguas: solo de las que caducaron el día anterior.
- FR-004 Valen las reglas de la 044: solo el nombre de pila y nada de lo que escriben las personas.
- FR-005 Cuándo caduca una solicitud no cambia.

## Fuera

- Avisos en el teléfono, y avisar al cuidador de que ha caducado: lo ve en sus reservas.
- Que no responder afecte a la posición o a la nota del cuidador.
