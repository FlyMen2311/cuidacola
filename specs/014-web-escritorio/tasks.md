# Tareas de la spec 014: Web de escritorio

- [x] T001 Auditoría y prueba técnica (2026-12-12). Capturas de 8 pantallas a 1440, 1024, 768 y 390 px. - **Prueba técnica superada** en react-native-web: `lg:` (color, `flex-row`, `grid-cols-3`,
      `hidden lg:flex`), `hover:` (cambia el fondo), `focus-visible:` (con Tab) y `sticky` funcionan
      como CSS real, sin medir la ventana. No hay que cambiar de herramienta. - **Ningún desplazamiento horizontal** a ningún ancho (0 px en las 32 capturas). - **Confirmado**: búsqueda, ficha, reservas, mascotas, cuenta y reservar son una columna de
      unos 450 px en el centro a 1440 px, con la barra de pestañas inferior de ancho completo y la
      barra «Pedir reserva» también. El **inicio** ya tiene composición de escritorio (héroe a la
      izquierda y acciones a la derecha), pero con la mitad del héroe vacía. - **No hay** estados de ratón ni de foco en los componentes compartidos. - Sin cuidadores de prueba no se ve la lista de resultados; las capturas usan el cuidador
      `map-test-1`, de la base local de desarrollo.
- [x] T002 Sistema responsivo y pantallas de muestra (2026-12-12): puntos de corte y `max-w-page` en
      los tokens; cursor, anillo de foco y `hover:` en `PressableScale`, botones, chips y tarjetas;
      búsqueda con mapa y ficha con reserva lateral. El producto la ve en vivo en el navegador.
- [x] T003 Navegación de escritorio: barra superior (`DesktopNav`) con insignia de no leídos, solo en
      web y desde `lg`; la barra inferior se oculta ahí. Incluye el enlace «saltar al contenido» y
      las regiones `main` y `nav`.
- [x] T004 Búsqueda: lista a la izquierda y mapa a la derecha, resaltado al pasar el ratón por una
      tarjeta, y pulsar un pin lleva la lista a su tarjeta. En tableta (640–1023 px) los resultados
      van en dos columnas.
- [x] T005 Ficha del cuidador y reserva: columna lateral fija; en reservar, resumen y botón en la
      columna lateral.
- [x] T006 Reservas como paneles (lista y detalle, con su dirección cada una). El chat es ancho, con
      Intro para enviar y la reserva completa en una columna de 400 px a su lado.
- [x] T007 La cuenta va en dos columnas en escritorio. Inicio ya tenía composición propia; acceso,
      registro, perfil, mascotas y valoraciones son formularios o listas cortas y se quedan en una
      columna de 576 px, que es lo adecuado.
- [x] T008 Revisión final (2026-12-12). - Proyecto de escritorio (1440 × 900) en Playwright además del móvil: 31 recorridos, varias
      vueltas seguidas sin fallos. Los fallos intermitentes que aparecieron al duplicar los
      proyectos eran nombres y correos de prueba repetidos en el mismo milisegundo; ahora son
      únicos. - Recorrido de búsqueda hasta la ficha **solo con teclado**, incluido el enlace de salto. - Auditoría automática (axe, WCAG 2.1 A y AA) de inicio, acceso, búsqueda, cuenta, mascotas,
      reservas y perfil, en móvil y escritorio. Encontró y se corrigieron que ninguna página tenía
      `<title>`, que las opciones de elección única no estaban en un `radiogroup`, que la barra
      inferior no era un `tablist` y que las tarjetas tenían una etiqueta sin su texto visible. - Sin desplazamiento lateral a 1440, 720 (zoom 200 %) y 320 px. - CLS en escritorio: 0,002 en inicio, 0,000 en acceso y 0,001 en búsqueda. - App nativa en el Android virtual: se ve como antes.
