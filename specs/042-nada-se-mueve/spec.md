# Spec 042: Nada se mueve al cargar

Estado: **aprobada el 2026-12-23** por el product owner, con su plan.
Depende de la 020 (pantallas simples) y la 033 (sin conexión).

## Qué y para qué

Al abrir una reserva terminada, el pago, la valoración y la disputa llegan cada uno a su tiempo. Cada parte que llega empuja hacia
abajo lo que ya se veía. Si alguien pulsa «Ayuda con esta reserva» justo entonces, el botón se le escapa y no pasa nada.

Medido el 2026-12-23 en la web, con respuestas lentas: «Ayuda con esta reserva» baja unos 90 píxeles, en móvil y ordenador. En «Tu oferta»,
en el móvil, los campos bajan 32. En las otras pantallas medidas no hay saltos, salvo en la cuenta del cuidador, que corrige la 041.

## Historias

### 1. Pulsar en una reserva sin que se mueva (P1)

- **Dado** que abro una reserva terminada con una conexión lenta, **cuando** ya veo un botón, **entonces** se queda en su sitio
  mientras llega lo demás.
- **Dado** que algo aún no ha llegado, **entonces** veo su hueco en gris, como en el resto de la app.

### 2. Lo mismo en «Tu oferta» (P2)

- **Dado** que abro «Tu oferta» en el móvil, **cuando** ya veo los campos, **entonces** no bajan.

## Requisitos

- FR-001 Un botón que ya se ve no cambia de sitio porque llegue otra parte de la página.
- FR-002 Lo que ya se sabe de la reserva (estado, fechas, mascotas, precio) se ve desde el primer momento, sin esperar al resto.
- FR-003 Si una parte no carga, su hueco desaparece y queda el aviso con «Reintentar» de la 033.
- FR-004 Lo que cambia porque alguien ha pulsado algo sí puede mover la página.

## Fuera

- Las animaciones de entrada de las tarjetas, que son cortas y las aprobó la 027.
