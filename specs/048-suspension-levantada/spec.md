# Spec 048: Saber que ya puedes entrar

Estado: **aprobada el 2026-12-24** por el product owner, con su plan.
Depende de la 011 (suspensiones, FR-006) y la 028 (quién levanta una suspensión).

## Qué y para qué

Cuando el equipo levanta una suspensión, solo recibe un correo quien había pedido una revisión. A los demás no se les dice nada. En
una suspensión sin fecha de fin, el primer correo decía que duraba «hasta que el equipo la reactive»: esa persona no tiene cómo
saber que ya puede entrar, salvo probando.

## Historias

### 1. Me avisan de que mi cuenta vuelve a estar activa (P1)

- **Dado** que estoy suspendido y no pedí una revisión, **cuando** el equipo levanta la suspensión, **entonces** recibo «Hemos
  levantado la suspensión de tu cuenta de Cuidacola», con el enlace para entrar.
- **Dado** que sí la había pedido, **entonces** el correo me dice además que esa revisión se cierra, como hoy.

## Requisitos

- FR-001 Sale un solo correo por suspensión levantada, también si dos administradores la levantan a la vez.
- FR-002 No cuenta el motivo ni quién la levantó: es una nota interna (028, FR-004).
- FR-003 El enlace solo abre la pantalla de entrar: no lleva el correo ni da acceso a la cuenta.
- FR-004 No se escribe a una cuenta borrada.

## Fuera

- Avisar cuando una suspensión con fecha termina sola: el primer correo ya dice el día.
- Cambios en las pantallas, en el panel o en cómo se decide.
