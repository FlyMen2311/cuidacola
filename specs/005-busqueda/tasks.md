# Tareas 005

- [x] T001 Coordenadas de códigos postales en la base de datos, con su generador.
- [x] T002 `GET /v1/sitters` con filtros, distancia y páginas, con pruebas de integración.
- [x] T003 Pantallas de búsqueda y ficha, entrada desde el inicio, recorrido de navegador y Android.
- [x] T004 API: coordenadas desplazadas y deterministas por cuidador (FR-007, FR-008), con pruebas
      de que el centro real no se puede recuperar y de que la respuesta no trae el código postal.
- [x] T005 Compilación de desarrollo propia (`expo-dev-client`, plugin de MapLibre, `docs/instalacion.md`
      actualizado) y prueba de que la app arranca en el Android virtual. **Primero y sola: sustituye a Expo Go.**
- [x] T005b Componente de mapa común (`maplibre-gl` en web, MapLibre nativo en móvil): zona y precio de
      cada cuidador, agrupación, el seleccionado siempre visible, tarjetas deslizables sincronizadas,
      alternar lista/mapa, atribución y «reducir movimiento». Probado en web y en Android virtual, con
      recorrido de navegador.
- [x] T005c «Buscar en esta zona»: la API acepta `lat` y `lng` (en vez de `postalCode`), solo dentro de
      España, y devuelve lo más cercano a ese punto sin guardarlo (FR-006). El punto se redondea a
      unos 1,1 km para que no se pueda acorralar el código postal de un cuidador preguntando muchas
      veces. El mapa avisa solo cuando lo mueve una persona y muestra el botón; el radio sale de lo
      que se ve. **Límite conocido:** con muchas preguntas de radio 5 km desde puntos distintos aún se
      puede acotar la zona de un cuidador a algo menos de 1 km; la limitación de peticiones de la API
      es lo que lo frena, y no se devuelve nunca el código postal.
- [ ] T005d Accesibilidad y rendimiento del mapa: lector de pantalla con voz, 60 fps en móvil real.
- [ ] T006 Web con renderizado en servidor: `output: "server"`, contenedor Node con
      `expo-server/adapter/express`, `compose.yaml`, healthcheck y CI; comprobar que todas las rutas
      arrancan y el recorrido de navegador sigue pasando. **Es el cambio de mayor riesgo: se hace antes que
  T007 y se prueba solo.**
- [ ] T007 Ficha pública indexable: `generateMetadata`, `schema.org`, 404 si no cumple FR-001, `noindex` en las
      pantallas con sesión (FR-011, FR-012).
- [ ] T008 `/sitemap.xml` y `/robots.txt` (ruta de API del servidor; comprobar que Expo lo permite en modo
      servidor) y prueba de que lo que ve un rastreador sin JavaScript contiene la ficha.
