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
- [x] T006 Web con renderizado en servidor: `web.output: "server"`, `apps/app/server.mjs` (Express con
      `expo-server/adapter/express`, compresión, cabeceras de seguridad, caché de un año para los
      ficheros con hash, `/healthz`), imagen de Node en vez de nginx (`pnpm deploy --prod`, usuario
      sin privilegios, 279 MB), `compose.yaml` y CI (la comprobación pide que `/search` ya traiga
      «Busca cuidador» en el HTML). Todas las rutas responden 200, las que no existen 404, y los 31
      recorridos de navegador pasan contra el servidor Node. No se registran las peticiones: un
      enlace de restablecer contraseña lleva su token en la dirección. **Pendiente de T007:** el
      título de cada pantalla y la ficha con sus datos en la primera respuesta (hoy el título es
      «Cuidacola» en todas y la ficha se rellena en el cliente).
- [x] T007 Ficha pública indexable: `loader` y `generateMetadata` de Expo Router (título, descripción,
      dirección canónica, tarjeta social con la foto), `schema.org` (`Service` con ofertas y valoración)
      en la propia página, sin apellidos ni código postal (FR-002), y 404 con `noindex` si no cumple
      FR-001 (la comprobación la hace `server.mjs`; el `loader` devuelve «no existe» para que la
      navegación interna no rompa). Cada pantalla pública tiene su título y las que exigen sesión
      llevan `noindex` (FR-012). El servidor llega a la API por `API_INTERNAL_URL`. Probado sin
      JavaScript (3 pruebas), sin errores de hidratación en Chrome y la app nativa sigue igual.
      **Límite:** `robots.txt` y el sitemap son T008; cada visita a una ficha hace 3 llamadas a la API
      (comprobación, metadatos y `loader`), que se pueden reducir con una caché corta si hace falta.
- [x] T008 `/sitemap.xml` y `/robots.txt` como rutas de API de Expo en el servidor Node (`+api.ts`;
      Expo lo permite en modo servidor). El sitemap sale de `GET /v1/sitemap` (solo ids y fecha de
      cambio de quien tiene página pública; 503 con `Retry-After` si la API no responde, nunca una lista
      inventada). `robots.txt` deja fuera las pantallas con sesión y anuncia el sitemap. **Un fallo
      evitado:** una regla `Disallow: /sitter` es un prefijo y habría cerrado todas las fichas
      `/sitters/…`; ahora es `/sitter$` y una prueba lo impide. Probado: 4 unitarias, el recorrido de
      navegador (sitemap real con el cuidador recién creado, sin datos privados) y las 3 que leen la
      primera respuesta sin JavaScript.
