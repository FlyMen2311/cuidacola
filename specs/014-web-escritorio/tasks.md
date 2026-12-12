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
      web y desde `lg`; la barra inferior se oculta ahí. Incluye el enlace «saltar al contenido» y las regiones `main` y `nav`.
- [x] T004 Búsqueda: lista a la izquierda y mapa a la derecha, resaltado al pasar el ratón por una
      tarjeta. Pendiente: tableta en dos columnas y pulsar un pin para llevar la lista a su tarjeta.
- [x] T005 Ficha del cuidador y reserva: columna lateral fija; en reservar, resumen y botón en la
      columna lateral.
- [x] T006 Reservas como paneles (lista y detalle, con su dirección cada una) y chat más ancho con
      Intro para enviar. El chat sigue sin la tarjeta de reserva a un lado.
- [ ] T007 Inicio, acceso, registro, perfil, cuenta, mascotas y valoraciones: hoy solo tienen un ancho
      de columna mayor (`lg:max-w-xl`); falta componerlas con rejilla donde convenga.
- [~] T008 Revisión final (2026-12-12). Hecho: - Proyecto de escritorio (1440 × 900) en Playwright además del móvil: 17 recorridos, 8 vueltas
  seguidas sin fallos. Los fallos intermitentes que aparecieron al duplicar los proyectos eran
  nombres y correos de prueba repetidos en el mismo milisegundo; ahora son únicos. - Recorrido de búsqueda hasta la ficha **solo con teclado**, incluido el enlace de salto. - App nativa en el Android virtual: la búsqueda, el mapa y la tarjeta se ven como antes. - Sin desplazamiento horizontal a 1440 ni a 390 px.
  Pendiente: - Tableta (640–1023 px) con la lista en dos columnas. - Pulsar un pin del mapa lleva la lista a su tarjeta. - La tarjeta de la reserva a un lado del chat. - Zoom del navegador al 200 %, CLS y auditoría de accesibilidad automática. - Composición en rejilla de inicio, mascotas y valoraciones (T007).
