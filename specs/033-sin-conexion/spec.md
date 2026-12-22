# Spec 033: Cuando falla la conexión

Estado: **aprobada el 2026-12-22** por el product owner, con su plan.
Amplía la 002 («sin conexión: mensaje claro y opción de reintentar»).

## Qué y para qué

Un móvil pierde la conexión muchas veces al día. El 2026-12-22 se cortó y se ralentizó la API en 13 pantallas. Ninguna se queda en
blanco, pero:

- **Se pierde lo escrito.** Si la conexión se va un momento y vuelves a la pestaña, el formulario de tu mascota, tu perfil o tu
  oferta se cambia por el aviso de error. Al reintentar, vuelve vacío o como estaba antes.
- El aviso dice siempre «No podemos cargar tu cuenta», aunque hayas abierto una reserva o un chat.
- En la ficha de un cuidador, si fallan las valoraciones desaparecen sin decirlo: parece que no tiene.
- Un enlace a la búsqueda con código postal, o recargar la página, enseña el formulario vacío en vez de los resultados.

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

### 3. Volver a la misma búsqueda (P3)

- **Dado** un enlace a la búsqueda con código postal y servicio, **entonces** busca al llegar.
- **Dada** una búsqueda hecha en la web, **cuando** recargo la página, **entonces** veo los mismos resultados.

## Reglas

- FR-001 Una comprobación que falla no quita de la pantalla lo que ya se había cargado.
- FR-002 Con la sesión cerrada en otro sitio o caducada no se sigue enseñando nada privado: solo se conserva si falló la conexión.
- FR-003 La dirección de la búsqueda lleva solo el código postal y el servicio. Ni el nombre ni la posición de nadie.

## Fuera de alcance

- Usar la app sin conexión, o guardar borradores al cerrar la pestaña.
- Que el resto de filtros y el mapa vayan en la dirección.

## Cómo sabremos que funciona

- SC-001 En los tres formularios, lo escrito sigue ahí tras perder la conexión y volver a la pestaña. Hoy se pierde en los tres.
- SC-002 Ninguna pantalla de una reserva o un chat habla de «tu cuenta» al fallar.
