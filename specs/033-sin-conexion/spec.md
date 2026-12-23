# Spec 033: Cuando falla la conexión

Estado: **aprobada el 2026-12-22** por el product owner, con su plan.
Enmienda aprobada por el product owner el 2026-12-22: las partes de una reserva también dicen que no han cargado (historia 2), y la búsqueda
se recuerda solo en la pestaña, sin el código postal en la dirección, como manda la 020 (historia 3).
Segunda enmienda, aprobada el 2026-12-22: el aviso de una reserva nombra solo lo que puede existir (FR-004).
Amplía la 002 («sin conexión: mensaje claro y opción de reintentar»).

## Qué y para qué

Un móvil pierde la conexión muchas veces al día. El 2026-12-22 se cortó y se ralentizó la API en 13 pantallas. Ninguna se queda en
blanco, pero:

- **Se pierde lo escrito.** Si la conexión se va un momento y vuelves a la pestaña, el formulario de tu mascota, tu perfil o tu
  oferta se cambia por el aviso de error. Al reintentar, vuelve vacío o como estaba antes.
- El aviso dice siempre «No podemos cargar tu cuenta», aunque hayas abierto una reserva o un chat.
- En la ficha de un cuidador, si fallan las valoraciones desaparecen sin decirlo: parece que no tiene.
- En una reserva aceptada, si falla la consulta del pago, «Pagar» desaparece sin decirlo: parece que no hay nada que pagar. La
  valoración, la disputa y los datos de cobro del cuidador callan igual.
- Recargar la página de la búsqueda enseña el formulario vacío en vez de los resultados.

## Historias

### 1. No perder lo que estaba escribiendo (P1)

- **Dado** un formulario a medias, **cuando** se va la conexión y vuelvo a la pestaña, **entonces** sigue en pantalla con lo que
  había escrito.
- **Dado** que guardo sin conexión, **entonces** el aviso sale junto al botón, como hoy, y no se borra nada.
- **Dado** que la sesión ha caducado de verdad, **entonces** se me pide entrar, como hoy.

### 2. Saber qué ha fallado (P2)

- **Dada** una pantalla que no carga, **entonces** conserva su título («Reserva», «Mis mascotas»…) y dice que no hay conexión, con
  «Reintentar».
- **Dada** la ficha de un cuidador cuyas valoraciones no cargan, **entonces** en su sitio lo dice, con «Reintentar».
- **Dada** una reserva en la que no carga el pago, la valoración o la disputa, **entonces** en su sitio lo dice, con «Reintentar», y el
  resto de la reserva se sigue viendo. Igual con los datos de cobro en la cuenta de un cuidador.

### 3. Volver a la misma búsqueda (P3)

- **Dada** una búsqueda hecha en la web, **cuando** recargo la página, **entonces** veo los mismos resultados.
- **Dada** una pestaña nueva, o la sesión cerrada, **entonces** la búsqueda anterior no aparece.

## Reglas

- FR-001 Una comprobación que falla no quita de la pantalla lo que ya se había cargado.
- FR-002 Con la sesión cerrada en otro sitio o caducada no se sigue enseñando nada privado: solo se conserva si falló la conexión.
- FR-003 El código postal buscado no sale en la dirección de la página (spec 020, D1). Se guarda solo en la pestaña y se borra al
  cerrarla o al cerrar sesión.
- FR-004 El aviso de una reserva nombra solo lo que puede existir en ella: pendiente o rechazada, ni la disputa ni la valoración. La
  disputa se llama «la ayuda con esta reserva», como el título de esa parte: leer «disputa» sin tener ninguna asusta.

## Fuera de alcance

- Compartir una búsqueda ya hecha con un enlace.
- Usar la app sin conexión, o guardar borradores al cerrar la pestaña.
- Que el resto de filtros y el mapa vayan en la dirección.

## Cómo sabremos que funciona

- SC-001 En los tres formularios, lo escrito sigue ahí tras perder la conexión y volver a la pestaña. Hoy se pierde en los tres.
- SC-002 Ninguna pantalla de una reserva o un chat habla de «tu cuenta» al fallar.
