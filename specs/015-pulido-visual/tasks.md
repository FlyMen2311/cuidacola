# Tareas de la spec 015

- [x] T001 Las fuentes de marca cargan en la web (el servidor sirve lo que cuelga de `.pnpm`) y hay una
      prueba de navegador que falla si no.
- [x] T002 Entrada en escritorio: panel de marca con las mascotas y la promesa a la izquierda y el
      formulario centrado a la derecha (acceso, registro, recuperar, despedida). Móvil sin cambios.
      Hecho hasta ahora: pantallas de acceso a dos mitades en escritorio (marca a la izquierda, formulario a la derecha) y el móvil sin cambios; verificado en Chrome y en el emulador.
- [x] T003 Búsqueda: el mapa llena el ancho que sobra hasta el borde, tarjetas más ricas (foto, nombre,
      valoración, servicios, precio) y aparición suave de la foto.
      Hecho hasta ahora: la lista ya no estira (basis fija) y el mapa llena el resto; las zonas solo se dibujan desde el nivel 15 o la del elegido, así que ya no se apilan en una mancha verde. Tarjetas con los servicios como etiquetas y «Nuevo» cuando aún no hay valoraciones. La aparición suave de la foto llegó con T009 (fundido al montar). Defecto conocido: en móvil el precio del elegido puede solaparse con el número de un grupo.
- [x] T004 Ficha del cuidador: composición ancha con galería, reseñas a la vista y reserva fija.
      Hecho hasta ahora: la reserva fija lista precios y la garantía de pago, y la cabecera es más grande. La galería la hizo la 019 (2026-12-17). Revisado (2026-12-19) con una reseña y su respuesta, en 1440 y 390 px: la nota junto a la ciudad, las estrellas, la respuesta en su recuadro y el menú de denunciar en cada una se leen bien. El hueco bajo «Valoraciones» es el alto táctil (44 px) del enlace «Cómo funcionan las valoraciones».
- [x] T005 Portada: aprovechar el ancho (héroe con más presencia, cómo funciona, confianza).
      Hecho hasta ahora: la mitad de marca de la portada lleva círculos, mascotas y logo más grandes; la columna de acciones se centra. Pendiente: «cómo funciona».
      Hecho: bloque «Cómo funciona» con tres líneas y marca de verificación, como los puntos de confianza (los círculos numerados no gustaron), solo desde escritorio.
- [x] T006 Escala tipográfica, espaciado, radios y sombras como sistema; texto de lectura de 14 px o más.
      Hecho hasta ahora (sin revisar aún renderizado): etiquetas y notas a 14 px como mínimo; variante de botón `critical`
      (rojo discreto) para las salidas sin vuelta atrás (borrar cuenta o mascota, cancelar y rechazar reservas); aviso de
      pagos de prueba legible (antes coral sobre blanco, sin contraste); un solo anillo de foco visible en la web (tinta
      con halo blanco, que se ve también sobre el verde); cuadros de texto sueltos (reseña, reporte, disputa, panel) unificados
      en `Field`, con el borde verde al enfocar; separación entre palabras de la fuente de marca. Hecho (2026-12-19): la escala
      de esquinas y sombras está en `docs/diseno.md`; `2xl` es ahora el token `field` (16 px, mismo valor) y `3xl` era `card`
      (24 px). Medido en la web: los cuadros de texto siguen a 16 px. Visto: si la fuente de marca tarda (máquina cargada), el
      texto sale un momento con serifa, porque el token no lleva familia genérica; no se añade porque en Android el valor es el
      nombre de la fuente.
- [x] T007 Barra de navegación (escritorio y móvil): estados, transiciones y detalles.
      Revisada renderizada: pestaña activa resaltada, contador de mensajes sin leer, barra inferior en móvil.
- [x] T008 Cuenta, mascotas, reservas, chat y panel: repaso pantalla a pantalla con el mismo criterio.
      Hecho hasta ahora: en escritorio, Reservas abre sola la más reciente en la mitad derecha (como un cliente de correo) en vez de una caja vacía.
      Pendiente: cuenta (más presencia), mascotas, chat y panel.
      Segunda pasada (sin revisar aún renderizado): cuenta con el aviso de mensajes arriba y una rejilla ordenada; las pantallas con
      ilustración (editar perfil) llevan en escritorio la cabecera compacta en lugar de una banda de móvil; las pantallas de carga
      muestran ya su título definitivo; ficha del cuidador con ciudad, etiqueta «Nuevo» y la línea de cancelaciones en positivo.
      Revisado (2026-12-19) en 1440 y 390 px, con la máquina en reposo: cuenta (tarjeta con el nombre y lista agrupada), mascotas,
      chat con mensajes de las dos partes y el resumen de la reserva al lado en escritorio, reserva terminada con sus valoraciones
      plegadas, y el panel con la lista de disputas. Sin nada que corregir.
- [x] T009 Movimiento: entradas, transiciones entre pantallas y microinteracciones, con «reducir
      movimiento».
      Hecho hasta ahora: las fotos aparecen con un fundido corto (entrada al montar, no al cargar: la web renderizada en servidor se perdería una carga que acabe antes de hidratar).
- [x] T010 Móvil: repaso completo en 360 y 390 px, con capturas (ver «Revisión móvil» abajo). El emulador de Android no está
      instalado en este equipo: se usó Chromium con emulación de móvil (táctil, escala 2).
- [x] T011 Revisión final: recorridos de navegador, accesibilidad, rendimiento y capturas (ver «Revisión móvil» abajo).

## Revisión renderizada (12 dic 2026, `main` tras #43 a #45)

Recorrido de 14 pantallas a 390 y 1280 px, más la oferta del cuidador, la cuenta de cuidador y el mapa en móvil.

- Bien: cuenta (aviso arriba, rejilla de dos columnas), editar perfil (cabecera compacta, un solo título), ficha del cuidador
  (ciudad, «Nuevo», cancelaciones en positivo), reserva y chat (aviso de pagos de prueba legible), calendario, formularios
  de mascota y de oferta, «Mis datos» (borrar cuenta en rojo discreto).
- Flojo: el correo largo se corta con «…» en la tarjeta de cuenta. (Mascotas en escritorio y la ficha sin reseñas se
  anotaron antes como flojas; no lo son: una lista corta en una columna centrada es lo normal.)
- Visto después: panel de administración en escritorio (estado vacío claro, lista y detalle) y ficha del cuidador con una
  reseña (valoración 5,0 junto a la ciudad, tarjeta legible) en escritorio y móvil.
- Límite conocido: en el mapa, el precio del cuidador seleccionado se dibuja siempre encima (a propósito) y puede tapar el
  número de un grupo pegado a su punto.
- Sin ver todavía: estados de error, el panel con disputas reales, movimiento (T009), emulador tras los últimos cambios.

## Cierre (12 dic 2026)

- Movimiento revisado en el código: solo `transform` y `opacity`; `Float`, `PressableScale`, `Skeleton` y la celebración respetan
  «reducir movimiento»; no hay transiciones CSS sueltas.
- Guía de interfaces web aplicada: un hallazgo, corregido (#48: sin corrector ni revisión ortográfica en los campos de correo).
- Estados de error vistos con la API parada: un hallazgo, corregido (#47: el título largo de la cabecera usa dos líneas).
- Decisiones abiertas, aplazadas a propósito: `expo-image` (cuando haya fotos reales en volumen), virtualizar listas (ninguna
  pasa de unas decenas) y modo oscuro (trabajo grande; la marca está pensada en claro).
- Visto al final: el panel con una disputa real (lista, versiones de cada parte, chat y decisión; un hallazgo, corregido: las
  fechas salían en ISO) y el emulador con la búsqueda y la cuenta tras los últimos cambios. Nada queda sin ver.

## Revisión móvil y final (12 dic 2026, `main` tras #60)

Recorrido de 21 pantallas (18 con sesión, 3 sin ella) a 390 y 360 px, con axe WCAG 2 A/AA, desbordes horizontales y objetivos
táctiles de menos de 40 px.

- Resultado: axe sin fallos, ningún desborde, ningún objetivo táctil pequeño. Texto de 12 px solo en las etiquetas de la barra
  inferior y en los contadores.
- Corregido: el correo largo de la cuenta se cortaba con «…» (ahora se parte); «Personas bloqueadas» vacía era dos líneas
  de texto (ahora estado vacío); el enlace de revisión inválido no tenía salida (ahora botón «Ir al inicio»).
- Rendimiento (Lighthouse móvil, red y CPU simuladas): la portada y la ficha pública tardaban **6,3 s y 6,4 s** en pintar el
  contenido principal. Causa: el HTML del servidor enviaba con `visibility:hidden` todo lo que tiene animación de entrada, y no se
  veía hasta que corría el JavaScript. Ahora lo que hay en la primera pintura se ve al instante y las animaciones solo se aplican
  a lo que aparece después (`entrance` en `motion.tsx`): **0,7–0,8 s**, rendimiento 63-65 → 74-80. Además, la fuente de marca se
  precarga desde el HTML.
- Corregido: la barra inferior pedía las reservas aunque no hubiera sesión (un 401 en la consola de cada visitante).
- Accesibilidad 100, buenas prácticas 100 y SEO 100 en portada, búsqueda y ficha pública.
- Límite conocido: el bloqueo del hilo principal sigue en 0,9–1,4 s con la CPU 4 veces más lenta (≈3 MB de JavaScript sin
  comprimir, 709 KB comprimidos). **Medido después (paquete con mapas de fuentes): el mapa no es la causa**, `maplibre-gl` ya es un
  fragmento aparte que solo descarga la búsqueda (a las demás páginas solo llegan 9 KB de CSS). El peso común está en
  `react-native-reanimated` (643 KB, 123 KB comprimidos), `zod` (528 KB, 95 KB), `expo-router` (460 KB), `react-native-web` (302 KB),
  `react-dom` (203 KB) y `culori` (128 KB). Probado y descartado: quitar de `zod` las 64 traducciones de mensajes (−289 KB, −40 KB
  comprimidos) no movió el TBT (1,07–1,15 s antes y después), así que no compensa el apaño en Metro. Lo único que podría mover la
  aguja es prescindir de `reanimated` (animaciones de entrada, flotación, toques) o cambiar `zod` por `zod/mini` (reescribir
  siete archivos de esquemas): trabajo grande de beneficio incierto; se aplaza hasta medir en un móvil real (002 T020).
- Sin hacer: probar en un móvil real (002 T020) y el emulador de Android.

## Repaso tras el botón de Google (13 dic 2026, rama `feat/launch-prep`)

Se repite el recorrido de 21 pantallas a 390 y 360 px, porque el botón «Continuar con Google» (con su icono) y el registro de
borrados se añadieron después de la revisión anterior.

- Resultado: axe sin fallos en las 21 pantallas a los dos anchos, ningún desborde, ningún objetivo táctil pequeño; solo el texto de
  12 px de la barra inferior y los contadores, como antes.
- El botón de Google, en «Entrar» y en «Crear cuenta» (también en modo cuidador), a 360, 390 y 1280 px: 52 px de alto, sin desborde,
  con el indicador de carga y desactivado mientras espera, y con el mensaje de error y la salida por correo si falla.
- Lighthouse móvil: rendimiento **76** (inicio) y **78** (búsqueda), accesibilidad, buenas prácticas y SEO a **100**, LCP 0,6 s,
  CLS 0, TBT de 1,0 a 1,2 s: igual que antes, sin regresión.
- La pantalla «Un último paso» (mayoría de edad y términos), que ve quien entra por primera vez con Google, con una cuenta sin
  consentimiento: 360, 390 y 1280 px, axe sin fallos, sin desborde y sin objetivos táctiles pequeños.
- Sin revisar: todo lo que exige un móvil real (002 T020).
