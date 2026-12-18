# Spec 013: Rediseño visual

Estado: **dirección aprobada el 2026-12-11**. El producto delegó en la recomendación de esta spec
(«hazlo lo que me recomiendas… simple para el usuario y guapo a nivel de diseño») en lugar de dar
referencias. Eso autoriza T001 y T002; **T002 termina con las pantallas de muestra para que el
producto las apruebe antes de rehacer el resto**. El resto se rehízo sin que constara esa aprobación; el
product owner aceptó el 2026-12-19, al aprobar el plan, las pantallas tal como están.

## Qué y para qué

Que Cuidacola se vea y se sienta como una app cara, cuidada y de confianza. El producto pide dejar
a una mascota con un desconocido y pagarle por ello; la primera impresión visual es parte de esa
confianza. Hoy la app es correcta y coherente, pero plana: no transmite calidad. Esta spec cambia
**cómo se ve y se mueve**, no qué hace. Ninguna regla de negocio, endpoint ni flujo cambia.

## Diagnóstico de partida

Visto en el emulador (inicio, acceso, perfil, reservas, detalle de reserva y pago):

1. **Jerarquía pobre.** Títulos enormes (`Tu perfil`, `Reserva`, `Mis reservas`) ocupan un cuarto
   de la pantalla y no dicen nada. Todo pesa igual.
2. **Botones iguales.** Una pila de botones verdes de ancho completo, sin distinguir la acción
   principal de las demás.
3. **Tarjetas planas.** Blancas, con sombra casi nula y sin contenido visual: pocas fotos, y el
   avatar del cuidador es un círculo amarillo vacío.
4. **Sin señales de confianza.** No hay valoraciones, insignias de verificación ni mención visible
   de que el pago está protegido.
5. **Navegación pobre.** Las pantallas principales se enlazan con botones dentro del perfil; no hay
   barra de navegación (la prevé `docs/diseno.md`, pero no existe).
6. **Controles del sistema a la vista.** El engranaje gris flota sobre todas las pantallas.
7. **Movimiento escaso.** Existe `Rise`, `Pop`, `Float` y `PressableScale`, pero casi no se usan
   en el recorrido real.
8. **Las pantallas que no he visto** (búsqueda, ficha del cuidador, reservar, chat, mascotas) se
   auditan en T001 antes de decidir nada sobre ellas.

## Criterio rector: simple de usar, bonito de ver

Cada decisión visual debe pasar las dos pruebas, y si choca la sencillez con lo vistoso gana la
sencillez. Se concreta así:

- **Una cosa principal por pantalla**, evidente en menos de 3 segundos.
- **Reservar en pocos pasos**: elegir fechas y mascota, confirmar y pagar. Los estudios de
  marketplaces coinciden en que cada paso extra pierde usuarios (fuentes de agencia, sin
  metodología; se toma como pauta, no como dato).
- **La confianza se muestra donde se decide**, no en una página aparte: verificado y valoración
  en la tarjeta y en la ficha, «pago protegido» junto al botón de pagar, reglas de cancelación
  legibles antes de confirmar.
- **Menos elementos, mejor ejecutados.** Preferir un buen espacio en blanco a otra tarjeta.
- **Lo bonito sirve para orientar**: el movimiento y el color indican qué es nuevo, qué está
  activo y qué ha ocurrido.
- Texto claro, de tamaño cómodo, sin jerga, y utilizable con una mano.

## Dirección (propuesta)

**Cálido, con acabado premium** (decidido por delegación del producto). Se conserva lo que ya es de la marca (la «C» con cola, las
mascotas ilustradas, el bosque y el coral) y se sube el nivel de ejecución.

- **Fotografía primero.** Las fotos de cuidadores y mascotas son las protagonistas. Imagen grande,
  esquinas generosas, degradado sutil bajo el texto cuando va encima.
- **Jerarquía tipográfica.** Una escala corta y consistente: un título de pantalla contenido, un
  título de sección, cuerpo y apoyo. Pesos reservados para lo que de verdad importa (precio,
  nombre, estado).
- **Una acción principal por pantalla.** Botón sólido para ella; secundarias como contorno o
  texto. Las acciones destructivas, apartadas y nunca con el mismo peso.
- **Profundidad suave.** Sombras de dos capas, bordes finos translúcidos y superficies que se
  distinguen entre sí. Nada de sombras duras.
- **Confianza visible.** Valoración con estrellas y número de reseñas, «pago protegido» en la
  reserva y en el pago, y la insignia de verificado **solo cuando exista la verificación real
  (spec 011)**: no se muestra una garantía que todavía no se da, y estados de reserva legibles de un vistazo.
- **Chat integrado con la reserva**, como hacen las apps de reservas (la reserva fija en la
  conversación) y los marketplaces (la confianza del otro lado en la cabecera). Se basa en
  pautas generales, no en una captura de Wallapop, que no he podido comprobar.
- **Navegación inferior** con Explorar, Reservas y Cuenta, con insignia de mensajes sin leer en Reservas:
  cada conversación cuelga de una reserva, así que el chat no tiene pestaña propia (T004).
- **Movimiento con intención.** Entradas escalonadas, transiciones compartidas entre la tarjeta
  del cuidador y su ficha, retroalimentación táctil al pulsar, esqueletos de carga en vez de
  pantallas en blanco y una celebración breve al confirmar una reserva o un pago.
- **Estados vacíos y de error con carácter**, con ilustración propia y una acción clara.

Lo que **no** cambia: la paleta base (`forest`, `coral`, `sun`, `cream`, `ink`) salvo que las
referencias pidan otra cosa, la tipografía Plus Jakarta Sans, los iconos Lucide y la marca.

## Reglas que se mantienen (no negociables)

- **FR-001** La fuente de verdad visual sigue siendo `packages/design-tokens/theme.css`. Un valor
  nuevo (sombra, escala, color) se define allí y se usa por clase; no se escribe en las pantallas.
- **FR-002** Todo movimiento respeta «reducir movimiento» del sistema y no es la única señal de nada.
- **FR-003** Contraste AA como mínimo, objetivos táctiles de 44 px o más, y etiquetas de
  accesibilidad en todo control que no tenga texto.
- **FR-004** La web pregenerada sigue siendo idéntica en el primer render (`useThemeColor`,
  `useHydrated`, `withUniwind`), según `docs/diseno.md`.
- **FR-005** Ninguna pantalla cambia de comportamiento. Las pruebas existentes siguen pasando sin
  tocarse salvo en textos o estructura visual que ellas mismas comprueben.
- **FR-006** Funciona igual en Android, iOS y web, y en pantallas pequeñas (360 px de ancho).
- **FR-007** Las fotos reales de personas se siguen mostrando como están; las ilustraciones solo
  sustituyen a las que faltan, nunca a una foto que existe.

## Historias

### 1. Una base visual coherente (P1)

1. **Dado** el sistema de diseño nuevo, **cuando** se construye una pantalla, **entonces** usa solo
   tokens y componentes compartidos, sin valores sueltos.
2. **Dado** que se cambia un token, **entonces** el cambio se ve en toda la app sin tocar pantallas.

### 2. El recorrido principal se ve premium (P1)

Pantallas de muestra, que se aprueban **antes** de rehacer el resto: **inicio**, **resultados de
búsqueda**, **ficha del cuidador** y **detalle de reserva con pago**.

1. **Dado** un dueño que busca cuidador, **entonces** ve tarjetas con foto grande, valoración,
   precio y distancia, y entra a la ficha con una transición fluida.
2. **Dado** una reserva, **entonces** su estado, el cuidador, la mascota y el pago se entienden de
   un vistazo y la acción siguiente es evidente.

### 3. Navegación como una app de primer nivel (P1)

1. **Dado** una persona con sesión, **entonces** siempre tiene a mano Explorar, Reservas y Cuenta, y
   sabe dónde está.
2. **Dado** que tiene mensajes sin leer, **entonces** lo ve en la barra.

### 4. El chat, pensado para reservar (P1)

El chat ya existe (spec 007: ligado a cada reserva, vive mientras está pendiente o aceptada y 14
días después). Esta spec solo cambia cómo se ve y se usa; no cambia sus reglas.

1. **Bandeja:** una lista de conversaciones con la foto del cuidador o del dueño, el último
   mensaje, la hora y una insignia de no leídos. Las que requieren acción van arriba.
2. **Cabecera de la conversación:** nombre, foto, valoración e insignia de verificado, para decidir
   sin salir del chat si hay confianza.
3. **Tarjeta de la reserva fija arriba:** servicio, fechas, mascota, precio y estado, con **la
   acción que toca** (por ejemplo «Pagar 9,50 €» cuando está aceptada y sin pagar). Así el chat y
   la reserva son lo mismo y nadie tiene que salir a buscar el pago.
4. **Mensajes** en burbujas claras, con hora y estado de leído, y con aviso fijo de que pagar y
   hablar dentro de la app es lo que protege la reserva (regla de la spec 008b).
5. **Campo de escritura cómodo a una mano**, que sube con el teclado sin tapar los mensajes.

Quedan **fuera**: ofertas y precios negociados dentro del chat (se descartó en la 008b, porque
invitan a pagar fuera y complican la comisión), fotos y notificaciones push (spec 007).

### 5. El resto de pantallas, al mismo nivel (P2)

Acceso y registro, perfil y cuenta, mascotas, reservar, chat, valoraciones y estados vacíos y de
error, con el mismo sistema.

### 6. Movimiento y detalle (P1)

La animación es parte del producto, no un añadido: tiene que sentirse cuidada y viva, como en las
mejores apps, sin estorbar ni ralentizar. Catálogo mínimo:

- **Logotipo vivo:** la cola de la «C» se dibuja al abrir la app y se mueve de forma sutil en la
  pantalla de inicio y de carga.
- **Entrada de pantallas:** los elementos aparecen escalonados con muelle, de arriba abajo.
- **Tarjeta a ficha:** la foto del cuidador crece hasta su ficha (transición compartida), si la
  prueba técnica de T002 la da por fiable.
- **Pulsar:** los botones y tarjetas se hunden ligeramente y devuelven una vibración suave.
- **Cargas:** esqueletos con brillo en lugar de pantallas en blanco.
- **Estados:** las insignias, el contador de mensajes y el estado de la reserva cambian con una
  pequeña animación, de modo que se note qué es nuevo.
- **Celebraciones breves:** al confirmar el pago o la reserva, una animación de éxito con las
  mascotas de la marca.
- **Listas y barra inferior:** deslizar con inercia natural, y la pestaña activa se desliza de un
  icono a otro.
- **Mascotas ilustradas** con pequeños gestos (parpadeo, movimiento de cola) en los estados vacíos.

Condiciones: 60 imágenes por segundo en un móvil de gama media, nada que dure más de unos
400–600 ms salvo la del logotipo y las celebraciones, y todo se reduce o desaparece con «reducir
movimiento» sin perder información.

#### Detalle

Transiciones entre pantallas, esqueletos de carga, retroalimentación táctil, celebración al
confirmar, y comprobación en modo «reducir movimiento».

## Fuera de alcance

- Modo oscuro (sigue previsto, no en este MVP).
- Cambiar textos, flujos, reglas o endpoints.
- Rediseñar la página de pago de Stripe, que no es nuestra.
- Nueva marca o nuevo logotipo: **el logotipo actual se queda tal cual** (decisión del producto,
  2026-12-11). Solo se le puede dar vida con movimiento, nunca cambiarlo.
- Fotografía de stock: solo fotos reales de usuarios e ilustraciones propias.

## Cómo se entrega y se verifica

- **Primero, la dirección.** T002 produce el sistema visual y las 4 pantallas de muestra,
  renderizadas y revisadas por mí en el emulador y en la web antes de enseñártelas. **No se rehace
  nada más hasta que apruebes esas muestras.**
- **Después, por tandas** de pantallas, cada una con su revisión visual y `pnpm check`.
- **Pruebas:** las existentes más una prueba de accesibilidad (contraste y objetivos táctiles)
  sobre los componentes nuevos.
- **Medidas de éxito:** que el producto lo apruebe tras ver las muestras; que ningún texto o
  elemento se corte o se solape a 360 px de ancho; que no baje la velocidad de arranque ni el
  rendimiento percibido; que `pnpm check` siga en verde.

## Decisiones tomadas por delegación

1. **Referencias:** el producto no las dio; el nivel lo fija esta spec y se valida con las muestras.
2. **Tono:** cálido con acabado premium.
3. **Color de marca:** se conserva el bosque y el coral; se revisan sus tonos y contrastes en T002.
4. **Maquetas previas:** hay unas anteriores del proyecto que no he podido leer; si el producto las
   quiere como punto de partida, que lo diga. Si no, se parte del sistema actual.

## Riesgos técnicos a comprobar en T002 (no se dan por buenos)

- **Transiciones compartidas entre pantallas** (de la tarjeta a la ficha): Reanimated las ofrece
  detrás de un indicador opcional y algunas librerías exigen un binario propio y no funcionan en
  Expo Go. Se prueba antes de prometerlas; si no son fiables, se sustituye por una entrada
  escalonada.
- **Barra inferior nativa de Expo Router**: su ruta de importación aún se llama «unstable».
  Se verifica su estabilidad en nuestra versión; si no, se usa la barra estándar.
- **Retroalimentación háptica y esqueletos de carga**: se añade `expo-haptics` con
  `pnpm exec expo install`, y los esqueletos con Reanimated, que ya está instalado.
- **Rendimiento en gama baja.** Las sombras, los degradados y las animaciones cuestan en móviles
  modestos. Habrá que medir en el emulador y decidir qué se simplifica.

## Nota de la 020

La 020 (pantallas más simples) mantiene este sistema y quita pasos: buscar desde la portada, una acción por pantalla y la cuenta
como lista. Las piezas de movimiento nuevas están en `components/motion.tsx` y en `docs/diseno.md`.
