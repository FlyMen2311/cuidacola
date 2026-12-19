# Spec 005: Búsqueda de cuidadores

Estado: historias 1 y 2 hechas y aprobadas por la autorización general del 2026-12-11. Historias 3 y 4
(mapa y fichas públicas en servidor): decisiones de alcance tomadas el 2026-12-12 y hechas (T004 a T008). El
product owner dejó constancia el 2026-12-19, al aprobar el plan, de que se aceptan tal como están.
Ampliada por la 019 (2026-12-17): la ficha pública enseña la galería del cuidador; la búsqueda y el mapa no cambian.

## Qué y para qué

Quien necesita cuidado encuentra personas cerca, ve lo que ofrecen y cuánto cuesta. Sin crear
cuenta: se mira primero y se registra al reservar.

## Historias

### 1. Buscar cerca (P1)

1. **Dado** un código postal, **cuando** busco, **entonces** veo cuidadores ordenados del más cercano
   al más lejano, con foto, nombre, municipio, distancia y precios.
2. **Dados** los filtros de servicio, animal, tamaño de perro, distancia y precio máximo, **cuando**
   busco, **entonces** solo veo quien los cumple.
3. **Dada** una búsqueda sin resultados, **entonces** lo veo explicado y puedo ampliar la distancia.
4. **Dada** una persona con perfil, **cuando** abre la búsqueda, **entonces** su código postal ya
   está escrito.

### 2. Ver una ficha (P1)

1. **Dado** un resultado, **cuando** lo abro, **entonces** veo presentación, servicios, precios,
   animales, tamaños y días.

### 3. Ver los resultados en un mapa (P2)

1. **Dada** una búsqueda con resultados, **cuando** abro la web, **entonces** puedo alternar entre lista
   y mapa, y el mapa muestra cada cuidador como una zona aproximada.
2. **Dado** un pin o zona, **cuando** lo toco, **entonces** veo la tarjeta del cuidador y abro su ficha.
3. **Dado** el mapa, **cuando** muevo o acerco la vista, **entonces** la lista no cambia hasta que
   toco «Buscar en esta zona», que repite la búsqueda alrededor del centro del mapa.
4. **Dada** la app en Android, iOS o web, **entonces** el mapa funciona igual y con el mismo aspecto.
5. **Dados** muchos cuidadores cercanos, **cuando** alejo la vista, **entonces** se agrupan en un
   círculo con su número, y al acercar se separan.
6. **Dado** el mapa, **entonces** cada cuidador se reconoce de un vistazo (su zona y su precio «desde»)
   y el que he tocado se destaca, aunque esté dentro de un grupo, con su tarjeta abajo (con su foto),
   que puedo deslizar para pasar al siguiente. La foto va en la tarjeta y no en el pin: así el mapa se
   dibuja igual en las tres plataformas y es más rápido.
7. **Dada** una persona que usa lector de pantalla o «reducir movimiento», **entonces** la lista
   sigue siendo la vía completa y accesible, y el mapa no anima la cámara.

### 4. Que los buscadores encuentren las fichas (P2)

1. **Dada** la URL de una ficha, **cuando** la pide un buscador o una red social, **entonces** la
   respuesta ya trae título, descripción, foto y contenido, sin ejecutar JavaScript.
2. **Dado** un cuidador que deja de cumplir FR-001 (sin foto, sin oferta o con el modo desactivado),
   **cuando** se pide su ficha, **entonces** responde 404 y no aparece en el sitemap.
3. **Dado** `/sitemap.xml`, **entonces** lista las fichas visibles, y `/robots.txt` lo enlaza.

## Reglas

- FR-001 Solo aparece quien tiene el modo cuidador activo, oferta y foto.
  Ampliado en la 018: tampoco aparece quien tiene la ficha oculta por el equipo, hasta que la corrija.
- FR-002 Nunca se muestran código postal, contacto ni apellidos completos.
- FR-003 La distancia se calcula entre centros de código postal y se redondea a kilómetros.
- FR-004 Distancias: 5, 10, 25 (por defecto) y 50 km. 20 resultados por página.
- FR-005 El precio máximo se aplica al servicio elegido, así que exige elegir uno.
- FR-006 La ubicación de quien busca no se guarda.
- FR-007 El mapa nunca sitúa a nadie en el centro de su código postal (revelaría el código, FR-002).
  Cada cuidador se dibuja como un círculo de unos 500 m cuyo centro está desplazado de forma
  **determinista** (derivada de su identificador y de un secreto del servidor, no de `Math.random`):
  si cambiara en cada consulta, promediando varias se recuperaría el centro real.
- FR-008 El desplazamiento se calcula en la API; la app nunca recibe las coordenadas reales.
- FR-009 Mapa con MapLibre en las tres plataformas: `@maplibre/maplibre-react-native` en Android e iOS
  (solo nueva arquitectura, RN ≥ 0.80, no funciona en Expo Go) y `maplibre-gl` en web, detrás de un
  mismo componente con la misma interfaz. Sin claves de pago.
- FR-009b Teselas: **OpenFreeMap** al principio (gratis, sin clave, uso comercial permitido, sin SLA).
  **No** `tile.openstreetmap.org`: su política permite retirar el acceso sin aviso, sin SLA y prohíbe
  usos sin conexión. Antes del lanzamiento (012) se pasa a **PMTiles de Protomaps alojado por nosotros**,
  para no depender de nadie. La atribución se muestra siempre.
- FR-010 En web, toda la aplicación se sirve con renderizado en servidor (Expo Router
  `web.output: "server"`, estable en SDK 58): Expo no permite mezclarlo con el export estático, así
  que **cambia cómo se despliega la web entera**, no solo las fichas.
- FR-011 La ficha pública pone en la primera respuesta el título, la descripción y la imagen
  (`generateMetadata`), y datos estructurados `schema.org`. Sin apellidos completos, código postal ni
  contacto (FR-002).
- FR-012 Las pantallas que exigen sesión (cuenta, reservas, chat) llevan `noindex` y están en
  `robots.txt`.

## Decisiones tomadas (cambiables)

- Coordenadas de códigos postales: [GeoNames](https://www.geonames.org) (CC BY 4.0), guardadas en la
  base de datos. Ninguna dirección sale a un servicio externo y no cuesta nada.
- Con búsquedas desde varios sitios se podría deducir el código postal de un cuidador, no su
  dirección. Se acepta.
- Orden por cercanía; el ranking por valoraciones llega con la 009.

## Decisiones del 2026-12-12 (cambiables)

- **SEO:** servidor Node para la web (Expo Router `output: "server"`) en lugar de páginas estáticas
  generadas al desplegar: los cambios de precios, fotos y altas se ven al instante. Coste: un
  contenedor Node que sustituye a nginx como servidor de la web (nginx puede seguir delante para TLS y
  caché de `/_expo/`), y el contenedor necesita llegar a la API. Hay que comprobar que la animación
  (Reanimated) y el resto de la app renderizan sin errores en el servidor.
- **Mapa:** en las tres plataformas desde el principio (decidido por el producto el 2026-12-12,
  que pide el mejor resultado posible). Consecuencia: **dejamos Expo Go** y la app móvil pasa a una
  compilación de desarrollo propia (`expo-dev-client`, `expo run:android`, sin cuenta de Expo). Hay que
  actualizar `docs/instalacion.md`. iOS se compila solo en un Mac o con EAS (cuenta de Expo); hoy
  podemos probar en Android virtual y en web.

## Criterio de calidad (para esta spec y para el resto de la app)

El producto pide que toda la app sea de lo mejor que hay y que funcione bien, **pero siga siendo
simple**. Se aplica el criterio rector de la spec 013 (una cosa principal por pantalla, menos
elementos mejor ejecutados) más estos mínimos medibles, que esta spec cumple y que pasan a ser
requisitos de las siguientes:

- Interacciones a 60 fps en un móvil de gama media real (no solo en emulador) y sin saltos de diseño al cargar.
- Cada pantalla tiene estado de carga, vacío y error (spec 013, T003) y funciona sin conexión sin romperse.
- Todo objetivo táctil de 48 dp o más, contraste AA y lector de pantalla probado con voz.
- Un recorrido principal con los menos pasos posibles; cada paso extra se justifica.
- «Reducir movimiento» respetado en todo, incluida la cámara del mapa.

## Fuera de alcance (pendiente)

- Mapa sin conexión (zonas descargadas): lo permite OpenFreeMap con límites, no es imprescindible ahora.
- Filtro por fechas, con el calendario de reservas (006).
- ~~Crédito a GeoNames visible dentro de la app~~: hecho, al pie de la búsqueda (`search.credit`).
