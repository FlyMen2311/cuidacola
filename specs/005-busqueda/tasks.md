# Tareas 005

- [x] T001 Coordenadas de códigos postales en la base de datos, con su generador.
- [x] T002 `GET /v1/sitters` con filtros, distancia y páginas, con pruebas de integración.
- [x] T003 Pantallas de búsqueda y ficha, entrada desde el inicio, recorrido de navegador y Android.
- [ ] T004 API: coordenadas desplazadas y deterministas por cuidador (FR-007, FR-008), con pruebas
      de que el centro real no se puede recuperar y de que la respuesta no trae el código postal.
- [ ] T005 Mapa en web con MapLibre, alternar lista/mapa, tarjeta al tocar, atribución (FR-009);
      la app móvil conserva solo la lista. Recorrido de navegador.
- [ ] T006 Web con renderizado en servidor: `output: "server"`, contenedor Node con
      `expo-server/adapter/express`, `compose.yaml`, healthcheck y CI; comprobar que todas las rutas
      arrancan y el recorrido de navegador sigue pasando. **Es el cambio de mayor riesgo: se hace antes que
  T007 y se prueba solo.**
- [ ] T007 Ficha pública indexable: `generateMetadata`, `schema.org`, 404 si no cumple FR-001, `noindex` en las
      pantallas con sesión (FR-011, FR-012).
- [ ] T008 `/sitemap.xml` y `/robots.txt` (ruta de API del servidor; comprobar que Expo lo permite en modo
      servidor) y prueba de que lo que ve un rastreador sin JavaScript contiene la ficha.
