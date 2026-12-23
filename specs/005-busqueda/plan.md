# Plan de la spec 005: Búsqueda de cuidadores

Estado: **aprobado el 2026-12-19** por el product owner, con lo que propone al final.
Es un plan **retrospectivo**: la spec se hizo sin plan el 2026-12-11 y
este documento describe, leído del código el 2026-12-19, cómo se construyó y dónde cumple o no la constitución. No cambia nada.

## Decisiones

**D1. Un módulo hexagonal `sitters`.** `domain/` guarda las reglas sin base de datos: las distancias permitidas y el tamaño de página
(`sitter-search.ts`), qué oferta es válida (`sitter-offer.ts`) y la zona del mapa (`sitter-area.ts`). La consulta va en
`adapters/drizzle-sitter-repository.ts` y la API en `GET /v1/sitters`, sin sesión.

**D2. Distancias con PostGIS entre centros de código postal** (FR-003). La tabla `postal_area` guarda el punto de cada código postal
de España, sacado de GeoNames (CC BY 4.0) con un generador propio (T001). La búsqueda filtra con `ST_DWithin` y ordena con
`ST_Distance`; ninguna dirección sale a un servicio externo.

**D3. Solo aparece quien puede ser reservado** (FR-001): modo cuidador activo, oferta, foto y, desde la 018, ficha no oculta por el
equipo. La misma condición decide el 404 de la ficha pública y el sitemap.

**D4. La zona del mapa nunca es el centro del código postal** (FR-007, FR-008). La API desplaza cada cuidador dos veces: una por
código postal (de 300 a 900 m) y otra propia (hasta 250 m), y lo dibuja como un círculo de 600 m. Los dos desplazamientos salen de un
HMAC con una clave derivada (HKDF) del secreto del servidor, así que son siempre los mismos: repetir la búsqueda no da nada nuevo. La
app no recibe nunca las coordenadas reales.

**D5. Lo que se busca no se guarda** (FR-006). Un punto de «Buscar en esta zona» se redondea antes de buscar, y el registro de la
API guarda la ruta sin los parámetros (`safeLogUrl`).

**D6. Mapa MapLibre en las tres plataformas** (FR-009): `maplibre-gl` en web y `@maplibre/maplibre-react-native` en móvil, detrás de
un componente común. Por eso la app móvil dejó Expo Go y usa una compilación de desarrollo propia (T005). Teselas de OpenFreeMap
(`features/search/map/map-style.ts`).

**D7. La web entera se sirve desde un servidor Node** (FR-010): `web.output: "server"` de Expo Router, con `apps/app/server.mjs`
(Express) en lugar de nginx. La ficha pública trae en la primera respuesta título, descripción, imagen y datos `schema.org`; el
sitemap y `robots.txt` son rutas del mismo servidor; las pantallas con sesión llevan `noindex`.

## Cómo cumple la constitución

- **I. La spec va primero:** las historias 1 y 2 se aprobaron por la autorización general del 2026-12-11, que la constitución actual ya
  no admite. Ver «Huecos».
- **III. Hexagonal:** sí (D1).
- **IV. Probar lo que puede hacer daño:** reglas en `domain/*.spec.ts` y en `adapters/area-noise.spec.ts`; integración en
  `test/search.e2e.spec.ts` (orden por distancia sin sesión, nada privado, cada filtro, lo que se rechaza, páginas de 20 sin repetir,
  la zona nunca en el centro y siempre igual); navegador en `e2e/tests/search.spec.js` (lista, mapa, solo teclado) y
  `e2e/tests/seo.spec.js` (primera respuesta, 404, `noindex`, sitemap).
- **VII. Privacidad:** sin código postal, contacto ni apellidos (prueba «shows nothing private»), D4 y D5.

## Huecos encontrados al escribir este plan

- **El estado de la spec está desfasado.** Dice que el mapa y las fichas públicas (historias 3 y 4) estaban «pendientes de que el
  producto apruebe esta spec antes de implementar», pero están hechos (T004 a T008). Las decisiones se tomaron el 2026-12-12 y nadie
  actualizó la línea. Hay que confirmar que se aprobaron y corregir el estado: es un cambio de la spec, así que va en su propia PR.
- **Nadie tiene la tarea de dejar OpenFreeMap antes de abrir.** FR-009b pide pasar a teselas PMTiles de Protomaps alojadas por
  nosotros antes del lanzamiento, pero ni las tareas de la 012 ni `docs/produccion.md` lo mencionan. OpenFreeMap no tiene SLA: si
  cae, el mapa sale vacío (la lista sigue funcionando).
- **T005d sigue abierta**: lector de pantalla con voz y 60 fps en un móvil real. Necesita un teléfono de verdad.

Si se aprueba, propongo añadir la tarea de las teselas a la 012 y corregir el estado de esta spec, en una PR de documentos.
