# Sistema de diseño (propuesta)

**Idea**: cálido, tranquilo y de confianza. Mucho aire, fotos grandes de mascotas, pocas cosas por pantalla.

| Token   | Valor     | Uso                                         |
| ------- | --------- | ------------------------------------------- |
| forest  | `#1F6F54` | acción principal, marca                     |
| coral   | `#FF7A59` | acentos y celebración (nunca texto pequeño) |
| sun     | `#FFC857` | estrellas de valoración                     |
| cream   | `#FBF7F2` | fondo                                       |
| surface | `#FFFFFF` | tarjetas                                    |
| ink     | `#1F2A24` | texto                                       |
| muted   | `#5C6B63` | texto secundario                            |

- Espaciado en múltiplos de 4.
- Esquinas (`rounded-*`): `control` 12 px (avisos y bloques dentro de una tarjeta, fotos pequeñas), `field` 16 px (cuadros de
  texto y filas de opción), `card` 24 px (tarjetas, hojas y burbujas del chat) y `full` (botones, etiquetas, avatares). Fuera de
  la escala solo la casilla (6 px), el borde de arriba de la hoja en el móvil (28 px) y el confeti.
- Sombras (`shadow-*`): `card` para lo que descansa sobre el fondo, `lift` para lo que flota encima (menús, hojas, el enlace de
  salto, y una tarjeta al pasar el ratón o al elegirla) y `bar` para la barra inferior. Nada más proyecta sombra.
- Tipografía: Plus Jakarta Sans.
- Iconos Lucide. Animaciones cortas y con muelle, solo para orientar. El muelle es `SPRING` (`motion.tsx`), con su masa dicha:
  la de Reanimated cambió de 1 a 4 y alargaba el rebote.
- Fuente de verdad: `packages/design-tokens/theme.css`.
- Navegación: Explorar · Reservas · Cuenta, abajo en el móvil y arriba en el ordenador. El chat vive dentro de cada reserva.
  Una persona puede ser dueña y cuidadora.
- Modo oscuro: previsto, no en el MVP.

Formularios: borde `line` `#849089` y errores `danger` `#B3261E`, con contraste AA.

## Marca, movimiento e ilustraciones

- **Marca**: una cola que se curva formando una «C». El trazo vive en
  `apps/app/src/components/brand/mark.ts`; los iconos se regeneran con `bash scripts/brand-icons.sh`.
- **Movimiento**: usar `components/motion.tsx`: `Rise`, `Pop`, `Float` y `PressableScale` para entrar y pulsar; `Unfold`
  (desplegar), `SlideUp` (hojas), `Movable` (cambiar de sitio) y `useGradual` (colores) para que se vea cambiar lo que cambia.
  Respeta «reducir movimiento». Todo lo que se mueve se mira en la web y en Android: lo que vale en uno puede fallar en el otro.
- **Títulos**: un título de sección lleva `accessibilityRole="header"` y es de nivel 2; el de la página añade `aria-level={1}`, y
  hay uno por pantalla (spec 035). Un nombre o un precio en letra grande no es un título.
- **Ilustraciones**: dibujos propios en `components/illustrations/`, para la marca y los
  estados vacíos. Las personas se muestran con fotos reales.
- **Web pregenerada**: el primer render del navegador debe ser igual al generado. Los colores
  fuera de clases se piden con `useThemeColor`, y lo que dependa de la URL espera a
  `useHydrated`. Los componentes de terceros no admiten clases sin `withUniwind`.

## Movimiento donde pasa algo (027)

- `Bounce` para lo que se acaba de elegir y el estado que cambia; `Arrive` para una cifra que sustituye a otra (nunca cuenta
  hacia arriba); `FadeAway` para lo que sobra; `useSaved()` para decir «Guardado» tras guardar.
- Las entradas (`Rise`, `Pop`) no tocan lo que llegó ya pintado desde el servidor.
- En el móvil, cuando el contenido alcanza el botón de volver de una cabecera, aparece `TopBar` con la flecha y el nombre.
  En las pantallas de entrada, `StatusGround` pone fondo detrás de la hora y la batería.

## Pantallas simples (020)

Reglas que dejó la 020 y que siguen las pantallas nuevas:

- **Una acción por pantalla.** Un titular que dice en qué punto está la cosa y, como mucho, un botón principal. Lo demás se pliega
  (`Fold`) o va a una hoja (`Sheet`): el precio, las valoraciones, la ayuda.
- **La portada busca.** Qué necesitas, código postal y «Buscar cuidador», sin pasar por otra pantalla.
- **Las tarjetas enseñan la casa** cuando hay fotos; la foto se pide solo cuando la tarjeta está cerca, también en la app.
- **La cuenta es una lista de filas** (`Rows`, `Row`): cabe sin desplazarse en un móvil de 390 × 844. En el ordenador la lista es el
  menú de la izquierda de cada parte de la cuenta (ver «Pantallas grandes»).
- **Se elige con el teclado**: lo que hace de radio, casilla, interruptor o pestaña responde a la barra espaciadora (`PressableScale`).
- **Sin huecos en el ordenador**: si una segunda columna no tiene nada que enseñar, no se pinta; la barra de arriba marca siempre la
  sección en la que estás.

## Pantallas grandes (023)

- **Todo empieza donde empieza el logo.** En el ordenador el contenido va dentro del ancho de la barra de arriba (`max-w-page`, 1280
  px, con `px-8`): empieza en el borde del logo y, si tiene columna al lado, acaba donde acaba la barra. Así nada salta de sitio al
  cambiar de pantalla. Lo mide `e2e/tests/wide-screens.spec.js` a 1280, 1440, 1920 y 2560 px. La portada y las pantallas sin barra
  (entrar, crear cuenta) son la excepción.
- **La cuenta, como Reservas.** Cada parte de la cuenta usa `Page` (o `Screen`) con `account`: en el ordenador se pinta con tu
  tarjeta y el menú a la izquierda (`features/account/frame.tsx`), sin flecha atrás, y la línea de la parte que se ve marcada
  (`Row` con `current`, que pone `aria-current`). El menú es el mismo de la lista del móvil (`features/account/menu.tsx`). `/account`
  lleva a `/profile`: cada parte tiene una sola dirección.
- **Nada acaba a medias (024).** La parte de la derecha llega hasta el final de la barra:
  - Las listas (mascotas, bloqueadas, mis datos) son una cuadrícula con `columns` (3 columnas desde 1280 px, o 2 con `columns={2}`);
    las celdas de una fila miden lo mismo. «Añadir mascota» es una tarjeta más, al final.
  - Un formulario no se estira (`max-w-xl`, 576 px) y lleva al lado, con `side`, lo que verán los demás: tu tarjeta en el perfil,
    la mascota en su formulario y tu resultado de búsqueda en tu oferta. Cambia mientras escribes, está oculto a los lectores
    de pantalla y se queda fijo al bajar. Por debajo de 1280 px va encima del formulario.
  - Las fotos de tu casa enseñan sus 8 huecos desde el principio, el primero el doble de grande.
  - Fuera de la cuenta, una página con una tarjeta al lado usa `aside` (pedir una revisión).
- **El móvil no cambia**: una pantalla cada vez, con su flecha atrás.

## Acabado (025)

- **Fotos de verdad en local.** `pnpm demo` crea seis cuidadores de Valencia con cara, fotos de su casa, oferta y una reserva
  terminada, para ver la app como la verá la gente; solo en local, una vez (`--again` para otro juego). Las fotos son de Pexels y
  su autor está en `e2e/demo/photos/CREDITS.md`. No van en la app publicada.
- **Una fila, un dato.** En una reserva y en el resumen al pedirla, cada dato es una fila con su marca de 40 px en un círculo verde
  suave, su etiqueta y su valor (`features/bookings/detail-row.tsx`). La mascota se ve con su foto, no con un icono. El estado del
  dinero es una etiqueta de color (`MoneyTag`). El total dice cómo se calcula («3 días × 9,50 €»).
- **Las mascotas se eligen por su cara**: los chips de `ChipGroup` aceptan `picture`.
- **La cara del cuidador** va a la izquierda del nombre, montada sobre la banda o la foto de su casa, con un aro blanco de 4 px.
- **Acciones.** En el ordenador, la acción principal va a la derecha, del ancho de su texto (mínimo 200 px, máximo 360) y la
  secundaria a su lado (`components/ui/actions.tsx`); en una tarjeta estrecha al lado (`wide`), la acción la llena. En el móvil,
  a todo lo ancho, una debajo de otra. El título de página mide 32 px (`--text-display`) desde `lg`, también en las partes de la cuenta.
- **Lo que más importa pesa más.** En la tarjeta de búsqueda, el nombre (20 px) pesa más que el precio (16 px), que va al pie; un
  cuidador sin reseñas dice «Nuevo» en texto junto a la distancia. El precio siempre con dos decimales cuando tiene céntimos,
  también en el mapa (`euros()`).
- **Cada cosa con su marca.** Las garantías llevan cada una su icono en un círculo verde; los pasos de «Cómo funciona», el suyo en
  un círculo cálido y sin números. Nunca la misma marca para cosas distintas.
- **Un chat vacío invita a escribir**: la cara de la otra persona, «Saluda a …» y tres primeros mensajes que se tocan y van al
  cuadro sin enviarse. El aviso de pagar dentro de la app va en su tarjeta, con o sin mensajes.
- **Una línea, entera para quien no ve.** Un dato largo que se corta (el correo en la cuenta) lleva `numberOfLines={1}` y el texto
  entero en su nombre accesible.

## Formularios por partes (026)

- Un formulario de editar va en una tarjeta por partes, cada una con su título, en el móvil y en el ordenador: la mascota
  («Quién es» y «Lo que tiene que saber el cuidador»), la oferta (una tarjeta por parte) y el perfil («Quién eres», «Dónde
  estás» y «Contacto»). Las partes de una misma tarjeta se separan con una línea.
- El botón de guardar va al final de la tarjeta, del ancho de su texto; «Cancelar», si lo hay, a su izquierda.
- El móvil usa las mismas piezas que el ordenador; solo cambia lo que va al lado (la vista previa), que en el móvil no cabe.
- Completar el perfil de una cuenta nueva sigue con los campos sueltos y el botón a todo lo ancho: es un paso, no una edición.

## Formularios que ayudan (029)

- Al guardar con algo mal, la pantalla va sola al primer campo que falla, sea un texto o una elección, y junto al botón sale
  «Revisa lo que está en rojo.» (`FormErrors`). Una elección usa `useChoiceRef` para que el móvil también baje o suba hasta ella.
- El error de un grupo de campos se pone en el primero de ellos: si no, no lleva a ninguna parte.
- Lo que deja de hacer falta deja de estar en rojo en el momento, sin volver a guardar.
- Los datos que el navegador o el teléfono ya saben (código postal, municipio, nombre, teléfono) llevan su `autoComplete`.

## Panel del equipo (030)

- Todas las pestañas usan `AdminFrame`: las pestañas en una fila, la lista a la izquierda (400 px) y el caso hasta el final de la
  barra. Los botones de decidir van con `Actions`, como en cualquier formulario.
- Una tarjeta que se pulsa no lleva un nombre puesto a mano: se lee lo que está escrito en ella.

## Lo elegido también se oye (031)

- La web no lee `accessibilityState`. Lo elegido lleva además su atributo: `aria-selected` en una pestaña, `aria-checked` en una
  opción y `aria-pressed` en un botón, como los días del calendario. El revisor automático no lo detecta: se prueba aparte.

## Letra grande y pantallas estrechas (032)

- Todo se lee a 320 px sin moverse hacia los lados (`narrow.spec.js`). Es también lo que ve quien amplía la web al 400 %.
- Lo que va a la derecha de un nombre baja debajo cuando no caben los dos; el nombre no se parte para hacerle sitio.
- El texto de un botón va centrado también cuando ocupa dos líneas.

## Cuando falla la conexión (033)

- Lo que ya se había cargado se queda, y lo que se estaba escribiendo también. Solo una sesión cerrada quita la pantalla.
- Lo que no se ha podido enviar se dice junto al botón pulsado (`FormErrors failure=`), nunca solo al principio de la página: desde el
  final de un formulario no se ve.
- Un botón que envía algo lleva `loading`: enseña que trabaja, también a un lector de pantalla, y no se envía dos veces.
- Una pantalla o una parte que no carga lo dice con su nombre y ofrece «Reintentar» (`ErrorState`). Las partes se leen con `useRead`.
  Que algo desaparezca sin decirlo se entiende como que no existe.
- «Volver» lleva al mismo sitio mientras carga que una vez cargada: `SignedIn` pide siempre `back`.
- La búsqueda se recuerda en la pestaña (`kept.ts`); el código postal no va en la dirección.

## Una pregunta se oye (034)

- Lo que ocupa el sitio del botón que lo abre (cancelar, bloquear, borrar, decidir…) usa `Question` y `useAsked`
  (`components/ui/question.tsx`): en la web el foco va a la pregunta, que se lee entera, y al echarse atrás vuelve al botón.
- El foco nunca salta solo a un botón que borra, cancela o bloquea.
- Al terminar, `back` va en lo que queda en su lugar (el botón o lo que dice que ya está). Si no queda nada, va a la página.
  Primero se recarga y después se cierra la pregunta, para que el botón no vuelva un instante.
