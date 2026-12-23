# Plan de la spec 024: La cuenta a lo ancho

Estado: **aprobado el 2026-12-19** por el product owner («si sigue», en respuesta a «apruebo el plan de la 024»), con la
maqueta de las secciones 1 a 9.

Solo cambia la app (`apps/app`); la API no cambia. Rutas relativas a `apps/app/src/`.

## Decisiones

- **D1. El marco de la cuenta deja de tener el ancho de un formulario.** `AccountPage` (`components/page.tsx`) ya no mete todo
  en `max-w-xl`: el título, la entrada, los errores y los avisos van a todo el ancho de la parte derecha, y lo de dentro elige su
  forma con D2 o D3. Lo que no elige nada (bloqueadas vacía, por ejemplo) sigue en `max-w-xl`, como hoy.
- **D2. Una lista es una cuadrícula.** Con `columns` (la opción que ya existe en `Page` y `Screen`), dentro del marco la parte
  derecha es `grid` con `lg:grid-cols-2 xl:grid-cols-3` y columnas de igual ancho (`minmax(0, 1fr)`: lo que no se corta, como
  la línea de cuidados, no ensancha su columna; es el fallo que tenía la maqueta). La usan mascotas, bloqueadas y mis datos.
  Fuera del marco `columns` sigue como hoy.
- **D3. Un formulario tiene algo al lado.** `Page` y `Screen` ganan `side`: lo que acompaña a un formulario. Dentro del marco, a
  partir de `xl` (1280 px), el formulario va en `max-w-xl` y `side` a su derecha, fijo al desplazarse (`sticky top-6`) y hasta el
  final de la barra. Entre `lg` y `xl` no cabe: `side` va encima del formulario. En el móvil, encima del formulario, que es
  donde hoy está la tarjeta del perfil, así que el móvil no cambia.
- **D4. La tarjeta de una mascota es una sola pieza** (`features/pets/pet-card.tsx`): foto o dibujo, nombre, especie · tamaño ·
  edad y, si tiene cuidados, la primera línea en un recuadro (`numberOfLines={1}`). La usan la lista (pulsable, lleva a editar)
  y la vista previa (D5). La edad se calcula como hoy.
- **D5. Añadir o editar una mascota, rediseñada** tras la revisión del product owner («que no parezca algo barato»; maqueta,
  sección 2). En el ordenador:
  - El formulario va en una tarjeta con dos partes: «Quién es» (nombre, qué es, tamaño, año) y «Lo que tiene que saber el
    cuidador» (cuidados, con la pista «Comida, medicinas, manías, miedos… Cuanto más cuentes, mejor la cuidarán»).
  - «Qué es» se elige con el dibujo de cada especie (`PetBadge`), en tres casillas; «Otro», con un «+».
  - El tamaño es un selector de tres partes con la elegida en blanco.
  - Junto al año sale la edad al momento («4 años»); vacío o imposible, nada.
  - Abajo, a la derecha, «Cancelar» (vuelve a «Mis mascotas») y «Guardar mascota» del ancho de su texto.
  - La vista previa sale de los valores del formulario (`useWatch`), con «Lo que verá el cuidador» y un ojo encima: la banda
    verde con sus círculos, la foto o el dibujo grande montado sobre ella, el nombre, las etiquetas (especie, tamaño, edad) y
    los cuidados con su icono. Es solo para mirar (R4): no se pulsa y está oculta a los lectores de pantalla (`aria-hidden`),
    que ya leen el formulario. Al editar, la foto y sus botones («Cambiar foto», «Quitar») van con ella.
    En el móvil el formulario no cambia (R1); las casillas con dibujo y el selector de tamaño quedan para la 025 si se aprueba.
- **D6. «Así te ven los demás»** (`MyPhoto`) pasa a ser el `side` del perfil. En el móvil queda donde está.
- **D7. «Añadir mascota» en el ordenador es la última celda de la cuadrícula** (`features/pets/add-pet-card.tsx`): borde
  discontinuo `line`, el «+» en un círculo `forest-soft` y el texto al lado, en una línea, centrados; ocupa el alto de su fila.
  Es un enlace a `/pet` con nombre «Añadir mascota». En el móvil sigue el botón.
- **D8. Mis datos** usa `columns`: las dos tarjetas lado a lado y del mismo alto. Sin títulos nuevos (la maqueta los tenía): en
  el móvil cambiarían una pantalla que la spec deja igual (R1), y cada tarjeta ya se entiende por su texto y su botón.
- **D9. Personas bloqueadas** usa `columns`; vacía, el aviso ocupa toda la fila (`col-span-full`).

- **D10. La oferta** (`app/sitter.tsx`) usa `side` con `features/sitter/offer-preview.tsx`: la tarjeta de la búsqueda (la misma
  pieza que pinta los resultados) y la cabecera de la ficha, desde los valores del formulario. Las partes van en tarjetas. En el
  ordenador sale la tarjeta de la galería; en el móvil se queda, porque allí no hay menú al lado.
- **D11. Las fotos de la casa** (`app/gallery.tsx`): una cuadrícula de 4 columnas con 8 huecos, el primero de 2 × 2 con «Elegir
  fotos»; las normas en `side`. Los huecos ocupados enseñan la foto con «Quitar», como hoy.
- **D12. Bloqueadas** (D9) lleva tarjeta con `Avatar` sin foto (la inicial), nombre y «Desde el …» con `blockedAt`, que la API ya
  devuelve; el vacío usa el icono del escudo.
- **D13. Pedir una revisión** (`app/appeal.tsx`) pasa al marco de página de la 023 (borde del logo) con `side` para los tres
  pasos. **Cuenta borrada** (`app/goodbye.tsx`) quita `back`, añade la marca y «Crear otra cuenta» (a `/sign-up`).

## Cómo cumple la constitución

- **I (spec antes que código):** spec aprobada con la maqueta; este plan, aprobado antes de programar.
- **IV (pruebas):** cada tarea añade su comprobación a `e2e/tests/wide-screens.spec.js` o `account-desktop.spec.js` antes del
  cambio y se ve fallar. Las de móvil (`account.spec.js`) siguen pasando, con las mismas pantallas.
- **XII (comparación):** en la spec.
- **Accesibilidad:** axe en cada pantalla tocada, en los dos tamaños (SC-4).

## Riesgos

- El marco lo usan todas las partes de la cuenta: un cambio en D1 se ve en todas. Por eso T001 mide antes de cambiar nada.
- La oferta y la galería del cuidador siguen en `max-w-xl` (fuera de alcance): tras esta spec serán las únicas partes de la
  cuenta con hueco a la derecha. Queda anotado para la spec siguiente.
