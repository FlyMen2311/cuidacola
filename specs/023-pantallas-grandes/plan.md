# Plan de la spec 023: La web en pantallas grandes

Estado: **aprobado el 2026-12-19** por el product owner, con la maqueta (T001).
Rutas relativas a `apps/app/src/`.

## Decisiones

- **D1. Sin rutas nuevas.** Cada sección de la cuenta conserva su archivo y su dirección: `/profile`, `/pets`, `/pet`, `/data`,
  `/blocked`, `/sitter` y `/gallery`. No se mueven a un grupo de Expo Router: un `_layout` nuevo cambiaría la pila de pantallas
  del móvil, y R1 pide que el móvil no cambie.
- **D2. Un marco para la cuenta en el ordenador.** `features/account/frame.tsx` exporta `AccountFrame`. En el ordenador
  (`useDesktop()`) pinta a la izquierda la tarjeta de la persona y el menú, y a la derecha lo que reciba; en el móvil devuelve lo
  que reciba, sin más. `Page` gana la opción `account`: con ella, en el ordenador, envuelve su contenido con el marco en lugar de
  centrarlo. Cada sección solo añade `account` a su `<Page>`.
- **D3. Un solo menú para móvil y ordenador (R2).** Las líneas de `app/(tabs)/account.tsx` (las comunes, `SitterRows` o
  `BecomeSitter`, y las de datos, bloqueadas y cerrar sesión) pasan a `features/account/menu.tsx`. La pantalla de la cuenta del
  móvil y el marco del ordenador usan la misma pieza, así que no pueden separarse.
- **D4. La sección actual.** `Row` gana `current`: en la web pone `aria-current="page"` en el enlace y lo pinta con fondo
  `forest-soft` y texto `forest`, como la reserva abierta en Reservas. `/pet` (una mascota) marca «Mis mascotas»; `/sitter` y
  `/gallery`, sus líneas de cuidador.
- **D5. `/account` en el ordenador abre «Editar perfil».** En el ordenador `/account` lleva a `/profile`, con el menú a la
  izquierda: cada parte tiene una sola dirección. La primera versión pintaba el perfil también en `/account`, y pulsar «Editar
  perfil» apilaba una segunda copia idéntica, que con la máquina cargada dejaba la buena sin mostrar (corregido el 2026-12-19). Por
  lo mismo, la línea de la parte que ya se ve reemplaza la pantalla en vez de apilar otra. El formulario sale de `app/profile.tsx`
  a `features/profile/profile-form.tsx` (T003). En el móvil `/account` sigue siendo la lista.
- **D6. Medidas.** El marco ocupa `max-w-page` (1280 px) con `px-8`, igual que la barra de arriba: su borde izquierdo es el del
  logo. Columna izquierda de 320 px fija; a la derecha, la sección con `max-w-xl` (576 px, R3), alineada a la izquierda. Entre 1024 y
  1280 px la izquierda se queda en 280 px.
- **D7. Historia 2.** `Page` con `aside` (pedir una reserva, la ficha del cuidador) pasa de `lg:max-w-5xl` a `lg:max-w-page`, con el
  mismo `px-8` que la barra. Reservas ya usa `max-w-page`; se comprueba su relleno. La portada no cambia (decisión 2). Las pantallas
  sin barra (entrar, crear cuenta, despedida, revisión) no cambian.
- **D8. Notas y avisos de la cuenta.** `MeasureNotice` y `GalleryNotice` siguen saliendo arriba de la cuenta en el móvil; en el
  ordenador van encima de la sección de la derecha, para que el menú no salte.

## Comparación (principio XII)

- **Rover:** en el ordenador la cuenta se abre desde el nombre, arriba a la derecha, en un desplegable («Your pets», ajustes de
  servicio…) y cada opción es una página aparte; la gestión de cuidador va en otra página con su propio apartado
  ([ayuda de Rover](https://aide-fr.rover.com/hc/en-gb/articles/52503418090004-Where-can-I-view-and-manage-the-different-areas-of-my-profile),
  [mascotas](https://support-ca.rover.com/hc/en-ca/articles/360037393211)). Para ir de una a otra hay que volver al desplegable.
- **Gudog:** no se encontró documentación pública de su cuenta en el ordenador; queda pendiente mirarlo con una cuenta.
- **Lo que hacemos mejor:** el menú siempre a la vista, igual al del móvil, y cada sección con su dirección. Es el patrón de los
  ajustes de la mayoría de webs de escritorio (lista a la izquierda, detalle a la derecha) y el mismo que ya usa nuestra Reservas.

## Cómo cumple la constitución

- **I.** Spec aprobada; este plan y las tareas se aprueban con la maqueta, antes del código.
- **III.** Es solo interfaz: componentes simples, sin capas.
- **IV.** Recorrido de navegador en escritorio (historia 1) y prueba de alineación (historia 2); los recorridos de móvil que ya
  existen deben seguir pasando sin cambios, que es la prueba de R1.
- **VI.** Menos pasos en el ordenador y menos huecos; tokens de `theme.css`, sin colores ni radios nuevos.
- **VIII.** Un código: el marco decide por ancho; el móvil y la app instalada pintan lo de hoy.
- **IX.** Nada fuera de lo pedido: ni modo oscuro ni rediseño de la portada.

## Riesgos

- **El formulario del perfil se mueve de archivo (D5).** Su recorrido de navegador (`account.spec.js`) lo cubre; se mueve sin
  cambios en una tarea propia antes de usarlo en el marco.
- **Volver atrás en el ordenador.** Hoy cada sección tiene flecha atrás a `/account`. En el marco sobra, porque el menú está a la
  vista; se quita solo en el ordenador.
- **Recorridos que buscan textos de la cuenta.** En el ordenador el menú y la sección están a la vez, así que un texto puede salir
  dos veces (por ejemplo «Editar perfil» como línea y como título). Los recorridos usan nombres accesibles por rol; se revisan.
