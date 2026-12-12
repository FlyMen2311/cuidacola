# Tareas 005

- [x] T001 Coordenadas de códigos postales en la base de datos, con su generador.
- [x] T002 `GET /v1/sitters` con filtros, distancia y páginas, con pruebas de integración.
- [x] T003 Pantallas de búsqueda y ficha, entrada desde el inicio, recorrido de navegador y Android.
- [ ] T004 API: coordenadas desplazadas y deterministas por cuidador (FR-007, FR-008), con pruebas
      de que el centro real no se puede recuperar y de que la respuesta no trae el código postal.
- [ ] T005 Compilación de desarrollo propia (`expo-dev-client`, plugin de MapLibre, `docs/instalacion.md`
      actualizado) y prueba de que la app arranca en el Android virtual. **Primero y sola: sustituye a Expo Go.**
- [ ] T005b Componente de mapa común (`maplibre-gl` en web, MapLibre nativo en móvil): fotos con precio,
      agrupación, tarjeta inferior deslizable, alternar lista/mapa, «Buscar en esta zona», atribución,
      «reducir movimiento». Recorrido de navegador y de Android.
- [ ] T006 Web con renderizado en servidor: `output: "server"`, contenedor Node con
      `expo-server/adapter/express`, `compose.yaml`, healthcheck y CI; comprobar que todas las rutas
      arrancan y el recorrido de navegador sigue pasando. **Es el cambio de mayor riesgo: se hace antes que
  T007 y se prueba solo.**
- [ ] T007 Ficha pública indexable: `generateMetadata`, `schema.org`, 404 si no cumple FR-001, `noindex` en las
      pantallas con sesión (FR-011, FR-012).
- [ ] T008 `/sitemap.xml` y `/robots.txt` (ruta de API del servidor; comprobar que Expo lo permite en modo
      servidor) y prueba de que lo que ve un rastreador sin JavaScript contiene la ficha.
