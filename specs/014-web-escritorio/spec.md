# Spec 014: Web de escritorio

Estado: **aprobada por el producto el 2026-12-12; implementada.**
Nace de una observación del producto: «¿por qué la web se ve como móvil?».

## Qué y para qué

Hoy Cuidacola en un ordenador es un teléfono en medio de una pantalla vacía. Para quien busca
cuidador desde casa, delante de un portátil (y para quien llega desde Google, spec 005), esa es la
primera impresión, y la web es donde más se comparan opciones. Esta spec hace que la web use bien una
pantalla grande: **cambia cómo se compone, no qué hace**. Ninguna regla de negocio, endpoint ni flujo
cambia, y **el móvil se queda exactamente como está**.

**Principio del producto: la web se ve como web y el móvil como móvil.** Cada plataforma se diseña
para cómo se usa (ratón, teclado y pantalla grande; o dedo y una mano), no una adaptada de la otra.

## Diagnóstico de partida

1. **Una sola columna de 448 px** (`max-w-md` en `Page`, en el chat y en el inicio) centrada en
   cualquier ancho. A 1440 px sobra el 70 % de la pantalla.
2. **Barra de pestañas inferior**, pensada para el pulgar, también en escritorio.
3. **Resultados en una lista vertical** de tarjetas anchas, sin rejilla ni mapa a la vista: se
   compara de uno en uno.
4. **Ficha del cuidador y reserva a pantalla completa**, sin aprovechar el ancho (foto grande a un
   lado, reserva fija al otro).
5. **Sin estados de ratón ni de teclado**: no hay ningún `hover:` ni `focus-visible` en la app, y en
   escritorio se navega con ratón y teclado, no con el dedo.
6. **Solo un punto de corte** usado (`md:` en el inicio). No hay un sistema de anchos.

## Criterio rector

El mismo que la spec 013 (**simple de usar, bonito de ver**; si chocan, gana la sencillez) y los
mínimos de calidad de la spec 005. Específico de escritorio:

- **Aprovechar el ancho sin llenarlo**: más contenido a la vista (comparar, mapa, detalle), no más
  elementos ni texto estirado. Líneas de lectura de 60–75 caracteres como mucho.
- **Lo que en móvil son pantallas sucesivas, en escritorio pueden ser paneles** a la vez (lista y
  mapa, bandeja y conversación), sin que nada pierda su ruta propia (URL compartible, SEO).
- **Pensado para ratón y teclado**: se ve qué es pulsable al pasar por encima, el foco del teclado
  siempre es visible y todo se puede hacer sin ratón.

## Historias

### 1. Navegación de escritorio (P1)

1. **Dado** un ancho de 1024 px o más, **entonces** hay una barra superior fija con el logotipo,
   Explorar, Reservas (con la insignia de no leídos) y Cuenta, y **no** hay barra inferior.
2. **Dado** un ancho menor, **entonces** todo sigue como hoy (barra inferior).
3. **Dado** cualquier ancho, **entonces** se sabe en qué sección se está.

### 2. Búsqueda con lista y mapa a la vez (P1)

1. **Dado** un ancho de escritorio, **cuando** busco, **entonces** veo a la izquierda los filtros y la
   lista de resultados y a la derecha el mapa, fijo, ocupando el alto de la pantalla.
2. **Dado** un resultado, **cuando** paso el ratón por encima, **entonces** su zona se resalta en el
   mapa y al revés (sin cambiar la búsqueda).
3. **Dado** un pin o una tarjeta, **cuando** lo pulso, **entonces** abro la ficha en su propia URL.
4. **Dado** el mapa, **cuando** lo muevo, **entonces** aparece «Buscar en esta zona» (spec 005, T005c).
5. **Dado** un ancho de tableta (640–1023 px), **entonces** la lista pasa a dos columnas y el mapa
   se alterna con la lista como en móvil.

### 3. Ficha del cuidador y reserva (P1)

1. **Dado** una ficha en escritorio, **entonces** la foto y el contenido (presentación, servicios,
   días, valoraciones) ocupan la columna principal y la **reserva** (precios, fechas, total, botón
   de pedir) queda fija a un lado mientras se desplaza el contenido.
2. **Dado** el formulario de reserva, **entonces** el calendario y el resumen se ven juntos, sin
   desplazarse entre ellos.

### 4. Reservas y chat como paneles (P2)

1. **Dado** un ancho de escritorio, **entonces** Reservas es una bandeja a la izquierda y la
   reserva elegida (con su chat y su pago) a la derecha; cada una conserva su URL.
2. **Dado** el chat, **entonces** la conversación usa todo el alto y la tarjeta de la reserva queda
   a un lado, no encima.

### 5. El resto, bien compuesto (P2)

Inicio, acceso, registro, perfil, cuenta, mascotas y valoraciones: contenedores de ancho adecuado
(formularios de 480–560 px centrados, con aire a los lados; pantallas de contenido en rejilla), no
una columna de móvil estirada. El **inicio** tiene un héroe a todo el ancho con la propuesta de
valor y el buscador a la vista.

### 6. Ratón y teclado (P1)

1. **Dado** cualquier elemento pulsable, **cuando** el puntero pasa por encima, **entonces** cambia
   de aspecto de forma sutil y el cursor es el de mano.
2. **Dado** el teclado, **entonces** el orden de tabulación es el visual, el foco se ve siempre
   (anillo de 2 px con contraste suficiente) y los paneles y el mapa se pueden usar sin ratón.
3. **Dado** un zoom del navegador del 200 %, **entonces** nada se corta ni obliga a desplazarse en
   horizontal.

## Reglas

- FR-001 **Puntos de corte**: móvil (menos de 640 px), tableta (640–1023) y escritorio (1024 o más),
  los de Tailwind (`sm`, `lg`) definidos una sola vez en los tokens. Ancho máximo del contenido:
  1280 px.
- FR-002 **Un único árbol de componentes**: se adapta con clases responsivas, sin duplicar pantallas
  para escritorio. Las clases son las del móvil y se **añaden** variantes `lg:`; el móvil no cambia.
- FR-003 **Nada de medir la ventana para componer** (`useWindowDimensions`) en el primer pintado: con
  renderizado en servidor (spec 005, T006) daría un salto o un error de hidratación. Se usa CSS
  (media queries). Medir se reserva a lo que lo necesite de verdad, tras montar.
- FR-004 **Móvil sin regresiones**: las capturas a 360 y 390 px de las pantallas tocadas son
  idénticas antes y después (salvo lo que se declare), y la app nativa no cambia.
- FR-005 La app **nativa** (Android e iOS) no cambia: esta spec es solo de web, incluida la web en un
  móvil o una tableta.
- FR-006 Las tarjetas de cuidador, el mapa y los formularios son los **mismos componentes** en
  todas las anchuras; solo cambia su disposición.
- FR-007 Hover, foco y teclado se resuelven en los componentes compartidos (botón, tarjeta, chip,
  campo), no pantalla a pantalla.
- FR-008 El mapa se redimensiona con su contenedor (`resize`) y no se recrea al cambiar de panel.
- FR-009 Accesibilidad: AA de contraste, objetivos de 48 dp en táctil (también en escritorio con
  pantalla táctil), navegación por regiones (`header`, `nav`, `main`, `aside`) y un enlace «saltar
  al contenido».
- FR-010 Rendimiento: sin saltos de diseño (CLS ≈ 0) al cargar ni al cambiar de ancho, y la lista no
  se vuelve a pedir al redimensionar.

## Decisiones tomadas (cambiables)

- **Qué cambia primero**: navegación y búsqueda con mapa, porque son lo que ve quien llega de
  Google y lo que más se compara. Después ficha, reservas y el resto.
- **Mismo código, no web aparte**: se descarta un segundo proyecto web (por ejemplo Next.js) porque
  duplicaría las pantallas (ya valorado en `docs/arquitectura.md`).
- **Paneles solo en escritorio**: en tableta y móvil los pasos siguen siendo pantallas.
- **Orden respecto a otras specs**: después de cerrar T005c y T005d de la 005 y **antes** del
  servidor Node (005, T006), porque este define el contenedor de la web, y conviene que la
  composición ya sea CSS cuando se pase a renderizar en servidor.

## Fuera de alcance

- Diseño propio de iPad o de tableta en la app nativa.
- Cambios de contenido, de reglas o de flujos.
- Modo oscuro (la app es clara por decisión de la 013).
- Una experiencia de escritorio distinta para cuidadores (panel de gestión, estadísticas): sería una
  spec propia.

## Medidas de éxito

- Capturas a **1440, 1024, 768 y 390 px** de cada pantalla, revisadas y aprobadas por el producto
  (T002 termina con muestras, como la 013).
- Sin desplazamiento horizontal a ningún ancho entre 320 y 1920 px, ni con zoom del 200 %.
- Recorridos de navegador (Playwright) con un proyecto de escritorio además del de móvil, y todos
  pasan; el móvil sigue pasando sin cambios.
- Recorrido completo (buscar, ver ficha, pedir reserva) **solo con teclado**.
- Auditoría de accesibilidad de navegador sin errores de nivel A/AA.

## Riesgos

- **Variantes responsivas de Uniwind** (`lg:`): ya se usa `md:` en el inicio, pero hay que confirmar
  que cubren todo lo necesario (estados `hover:` y `focus-visible:`, `sticky`, rejilla) en
  react-native-web. **T001 lo comprueba antes de diseñar nada.**
- **Paneles con rutas propias** en Expo Router: la bandeja y la reserva son hoy pantallas distintas;
  mostrarlas a la vez pide un diseño de rutas (diseños anidados) que no rompa los enlaces ni el
  móvil.
- **Mapa fijo con scroll de lista**: gestos y desplazamiento en web (rueda del ratón sobre el mapa).
- El trabajo de T002 puede obligar a tocar componentes compartidos usados por la app nativa; hay que
  proteger el móvil con las pruebas de captura.

## Nota de la 020

La 020 quita las columnas vacías: Reservas y Explorar solo pintan la segunda columna cuando hay algo que enseñar, la cuenta va
en una tarjeta y una columna, y la barra de arriba marca la sección también en la oferta, la galería y al pedir una reserva.
