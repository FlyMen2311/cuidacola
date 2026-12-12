# Tareas de la spec 014: Web de escritorio

- [x] T001 Auditoría y prueba técnica (2026-12-12). Capturas de 8 pantallas a 1440, 1024, 768 y 390 px. - **Prueba técnica superada** en react-native-web: `lg:` (color, `flex-row`, `grid-cols-3`,
      `hidden lg:flex`), `hover:` (cambia el fondo), `focus-visible:` (con Tab) y `sticky` funcionan
      como CSS real, sin medir la ventana. No hay que cambiar de herramienta. - **Ningún desplazamiento horizontal** a ningún ancho (0 px en las 32 capturas). - **Confirmado**: búsqueda, ficha, reservas, mascotas, cuenta y reservar son una columna de
      unos 450 px en el centro a 1440 px, con la barra de pestañas inferior de ancho completo y la
      barra «Pedir reserva» también. El **inicio** ya tiene composición de escritorio (héroe a la
      izquierda y acciones a la derecha), pero con la mitad del héroe vacía. - **No hay** estados de ratón ni de foco en los componentes compartidos. - Sin cuidadores de prueba no se ve la lista de resultados; las capturas usan el cuidador
      `map-test-1`, de la base local de desarrollo.
- [ ] T002 Sistema responsivo y dos pantallas de muestra (**búsqueda con mapa** y **ficha con reserva
      lateral**): puntos de corte y ancho máximo en tokens, contenedores, estados de ratón y foco en los
      componentes compartidos. **Se detiene aquí para que el producto apruebe.**
- [ ] T003 Navegación de escritorio: barra superior con insignia de no leídos, enlace «saltar al
      contenido» y regiones semánticas.
- [ ] T004 Búsqueda: filtros y lista a la izquierda, mapa fijo a la derecha, resaltado cruzado y
      tableta en dos columnas.
- [ ] T005 Ficha del cuidador y reserva: columna lateral fija.
- [ ] T006 Reservas y chat como paneles, con diseño de rutas anidado y URLs propias.
- [ ] T007 Inicio, acceso, registro, perfil, cuenta, mascotas y valoraciones.
- [ ] T008 Revisión final: accesibilidad, solo teclado, zoom 200 %, CLS, proyecto de escritorio en
      Playwright, y comprobación de que el móvil y la app nativa no han cambiado.
