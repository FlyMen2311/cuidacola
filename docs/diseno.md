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
- Iconos Lucide. Animaciones cortas y con muelle, solo para orientar.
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
- **Ilustraciones**: dibujos propios en `components/illustrations/`, para la marca y los
  estados vacíos. Las personas se muestran con fotos reales.
- **Web pregenerada**: el primer render del navegador debe ser igual al generado. Los colores
  fuera de clases se piden con `useThemeColor`, y lo que dependa de la URL espera a
  `useHydrated`. Los componentes de terceros no admiten clases sin `withUniwind`.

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
