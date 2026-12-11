# Spec 005: Búsqueda de cuidadores

Estado: historias 1 y 2 hechas y aprobadas por la autorización general del 2026-12-11. **Historias 3 y 4
(mapa y fichas públicas en servidor): decisiones de alcance tomadas el 2026-12-12; pendientes de que el
producto apruebe esta spec antes de implementar.**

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
3. **Dado** el mapa, **cuando** muevo o acerco la vista, **entonces** la lista no cambia: la búsqueda
   solo se repite con el botón «Buscar».
4. **Dada** la app móvil, **entonces** sigo viendo solo la lista, sin ningún control roto o a medias.

### 4. Que los buscadores encuentren las fichas (P2)

1. **Dada** la URL de una ficha, **cuando** la pide un buscador o una red social, **entonces** la
   respuesta ya trae título, descripción, foto y contenido, sin ejecutar JavaScript.
2. **Dado** un cuidador que deja de cumplir FR-001 (sin foto, sin oferta o con el modo desactivado),
   **cuando** se pide su ficha, **entonces** responde 404 y no aparece en el sitemap.
3. **Dado** `/sitemap.xml`, **entonces** lista las fichas visibles, y `/robots.txt` lo enlaza.

## Reglas

- FR-001 Solo aparece quien tiene el modo cuidador activo, oferta y foto.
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
- FR-009 El mapa usa teselas abiertas (OpenStreetMap o un proveedor compatible) a través de MapLibre,
  sin claves de pago. Hay que cumplir la política de uso de teselas y mostrar su atribución; para el
  lanzamiento (012) se valora un proveedor propio.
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
- **Mapa:** primero web con MapLibre; en móvil sigue la lista hasta tener compilación propia
  (spec 012), porque Android con Google Maps exige cuenta de pago y Expo Go no incluye mapas nativos.
  Así no hay que abandonar Expo Go para probar.

## Fuera de alcance (pendiente)

- Mapa en iOS y Android (con la compilación propia, spec 012).
- Filtro por fechas, con el calendario de reservas (006).
- Crédito a GeoNames visible dentro de la app, antes del lanzamiento (012); hoy está en el README.
