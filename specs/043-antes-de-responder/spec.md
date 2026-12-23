# Spec 043: Antes de responder

Estado: **aprobada el 2026-12-23** por el product owner, con su plan.
Depende de la 006 (reservas), la 008 (pagos) y la 020 (pantallas simples).

## Qué y para qué

El 2026-12-23 se recorrió una reserva por las dos partes, en móvil y ordenador. Faltan tres datos cuando hay que decidir:

- Las fechas se leen «28 dic», sin el día de la semana. Hay que mirar el calendario para saber si ese día se puede.
- El cuidador acepta viendo «9,50 €», que es lo que paga el dueño. Lo que cobrará él está dentro de una línea plegada.
- Una solicitud sin responder caduca al pasar el día en que empieza, y ninguna de las dos partes lo lee en ningún sitio.

## Historias

### 1. El cuidador decide con todo a la vista (P1)

- **Dado** que me piden una reserva, **cuando** la abro, **entonces** leo junto a «Aceptar» cuánto recibiré, ya sin la comisión, y
  hasta qué día puedo responder.

### 2. El dueño sabe hasta cuándo esperar (P2)

- **Dado** que he pedido una reserva, **cuando** la abro, **entonces** leo hasta qué día puede responder el cuidador.

### 3. El día de la semana en las fechas (P2)

- **Dado** que miro mis reservas o una de ellas, **entonces** las fechas dicen el día: «lun, 28 dic».

## Requisitos

- FR-001 Lo que recibirá el cuidador es la cifra que ya calcula la API; la app no calcula dinero.
- FR-002 Si esa cifra no carga, no se escribe ninguna; «Aceptar» sigue funcionando y queda el aviso de la 033.
- FR-003 El último día para responder es el primero de la reserva, que es la regla de hoy. No cambia.
- FR-004 El día de la semana sale en la lista de reservas, en la reserva, en el chat y al pedirla.
- FR-005 Nada se sale ni se monta en un móvil de 320 píxeles ni con la letra ampliada (032), ni se mueve al cargar (042).

## Fuera

- Cambiar cuándo caduca una solicitud, la comisión o los correos.
- El panel del equipo.
