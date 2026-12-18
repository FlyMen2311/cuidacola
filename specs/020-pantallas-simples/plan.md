# Plan de la spec 020: Pantallas más simples

Sin dependencias nuevas, sin migraciones y sin colores nuevos. Casi todo es componer de otra forma lo que ya hay. La API solo añade dos
campos. Cada pantalla va en su propia PR y deja la app completa y publicable.

## Decisiones

**D1. El buscador de la portada usa las mismas reglas que la búsqueda.** Comparte `searchSchema` y los mensajes de error. Al pulsar
«Buscar» se abre `/search?service=boarding`, y la búsqueda rellena el formulario y busca sola. El código postal **no va en la dirección**:
es un dato personal y quedaría en el historial y en los registros (principio VII). La portada lo deja en la memoria de la app y la
búsqueda lo recoge una sola vez; no se guarda en el dispositivo. A cambio, al recargar los resultados hay que volver a escribirlo, salvo
quien tiene perfil, que lo encuentra puesto, como hoy.

**D2. La tarjeta enseña la primera foto de la galería.** La búsqueda devuelve `home`, la foto pequeña (640 px) con su ancho y su alto, o
nada. Sale en la misma consulta, sin una petición por tarjeta, y siempre de la galería actual: si el equipo retira esa foto o el cuidador
la quita, la siguiente búsqueda ya trae otra o ninguna. El orden no se toca (FR-006). El mapa no cambia.

**D3. El precio dice por qué es.** Si se busca un servicio, se enseña el suyo. Si se busca «Todo», el más barato, con «Desde» y su unidad.
Una sola función pura lo decide para la tarjeta y para la ficha.

**D4. La ficha empieza por la casa.** Con galería, la primera foto va arriba de borde a borde y abre el visor de la 019; nombre, cara,
valoración y precio quedan justo debajo. Sin galería se queda la cabecera verde con la cara, más baja. La foto sigue en la página que
manda el servidor (`picture.web.tsx`), para no perder los 2,5 segundos de la 019.

**D5. Un menú de tres puntos, propio y único.** `components/ui/menu.tsx`: un botón de 44 px y una hoja que sale de abajo en el móvil o junto
al botón en escritorio. Se hace con el `Modal` que ya usa el visor. El botón dice de quién es («Más opciones: valoración de Nora»), Escape
y tocar fuera la cierran y el foco vuelve a su sitio. Lo usan la ficha, cada valoración y cada respuesta.

**D6. Qué me toca, en una función pura.** `features/bookings/groups.ts` reparte las reservas:

| Grupo        | Qué entra                                                               |
| ------------ | ----------------------------------------------------------------------- |
| Te toca a ti | Pagar (dueño), aceptar o rechazar (cuidador), contestar a una disputa   |
| Próximas     | Pedidas, esperando el pago de la otra parte y confirmadas, por fecha    |
| Anteriores   | Terminadas, canceladas, rechazadas y caducadas, la más reciente primero |

Para la disputa, la lista necesita saberlo: la API añade `disputeToAnswer`, verdadero solo para quien debe contestar y dentro de su plazo. En
escritorio, la columna de la izquierda usa los mismos grupos.

**D7. Una acción principal por reserva.** `features/bookings/next-step.ts`, también pura, decide la frase de estado y la acción, por este
orden: contestar a la disputa, pagar, aceptar, valorar, escribir. «Rechazar» acompaña a «Aceptar» como secundaria. Los datos de la reserva
van en una caja; el dinero, en una línea dentro de ella con su detalle al tocarla. Antes de pagar, el total, la cancelación y el pago
retenido siguen escritos sin tocar nada (FR-007).

**D8. «Ayuda con esta reserva» se abre en la misma pantalla.** Dentro están cancelar, abrir una disputa, denunciar y bloquear, con los
componentes de hoy. Si ya hay una disputa abierta, su bloque sale arriba, fuera de la ayuda. El formulario de valorar se abre desde su
botón, y las valoraciones ya hechas se pliegan en una fila.

**D9. Cuenta, con filas.** `components/ui/row.tsx`: icono, texto, dato opcional y flecha; es un enlace de verdad en la web. La foto se cambia y
se quita en «Editar perfil». El botón que hoy avisa de solicitudes o
mensajes pendientes desaparece: el número de la pestaña «Reservas», que hoy solo cuenta mensajes, suma también lo que te toca (D6). Los avisos de medidas (018 y 019) siguen
arriba del todo. Quien no cuida ve la invitación de hoy, en una sola fila destacada.

**D10. La oferta pide solo lo que se ofrece.** Cada servicio es un interruptor que, encendido, enseña su precio. Apagarlo no borra lo escrito
hasta guardar. Al guardar, un servicio apagado va sin precio, como hoy un campo vacío: la API no cambia. Los siete días caben en una línea
desde 360 px.

**D11. Las fotos de la casa, en cuadrícula.** Tres por fila en el móvil y cuatro en escritorio. Tocar una abre la hoja de D5 con su
descripción, «Antes», «Después», «Poner la primera» y «Quitar». No se arrastra: con el dedo choca con desplazarse y no se puede hacer con
teclado.

**D12. La barra de estado del móvil.** Cada pantalla dice si su cabecera es oscura y la app pone los iconos claros u oscuros, también al
volver atrás. Sobre una foto hay un velo oscuro arriba para que se lean siempre.

**D13. Código propio de la web (principio VIII).** Solo `menu.web.tsx`, si el `Modal` de la web no devuelve bien el foco; se decide en su
tarea y, si no hace falta, no existe.

**D14. Pantallas vacías y monitores grandes (FR-013).** `workspace.tsx` y `search.tsx` pintan la segunda columna solo con reservas o con
resultados:

- **Reservas sin ninguna:** una tarjeta centrada con el dibujo, «Aún no tienes reservas», los tres pasos de «Cómo funciona», que ya están
  escritos en la portada, y «Buscar cuidador».
- **Explorar antes de buscar:** el formulario centrado. El mapa aparece con los resultados.
- **Portada:** el texto y el buscador quedan junto al dibujo, dentro del ancho de página, y el verde sigue hasta el borde.
- Mientras carga no se enseña el estado vacío, para que la pantalla no salte.

**D15. Animar los cambios (FR-014).** Las entradas, las pulsaciones y la celebración ya existían (013). Se añaden piezas a
`components/motion.tsx` y las usan los componentes comunes, no cada pantalla: `Unfold` (lo que abre `Fold` o un interruptor de la oferta),
`SlideUp` (la hoja), `Movable` (las fotos de la cuadrícula) y `useGradual` (el interruptor y la flecha). Duran 220 ms, 260 la hoja, y van
con Reanimated, que ya está. No se anima la salida de las hojas ni las fotos al cargar: lo primero haría esperar y lo segundo, parpadear.

## Contratos (solo añaden)

- `GET /v1/sitters`: cada cuidador lleva `home: { photo, width, height } | null`.
- `GET /v1/me/bookings` y `GET /v1/me/bookings/:id`: `disputeToAnswer: boolean`.

## Cómo cumple la constitución

- **I:** spec, plan y tareas en `main` antes del código. **III:** las reglas (grupos, siguiente paso, precio) son funciones puras con prueba.
- **II:** no se toca el dinero; antes de pagar se sigue leyendo todo lo de hoy. **V:** los dos campos son nuevos y nadie deja de recibir nada.
- **VII:** la búsqueda solo enseña fotos que ya son públicas, y el código postal no sale en la dirección (D1). **VIII:** una app; D13 justifica la única excepción posible.
- **IX:** nada nuevo en la arquitectura. **XII:** Rover y Gudog tienen el buscador en la portada (visto el 2026-12-17); aquí, además, el precio
  dice su unidad y la tarjeta enseña la casa.

## Pruebas

- **API:** `home` es la primera foto, cambia al reordenar, pasa a la siguiente al retirarla y es nula sin galería; las fotos no cambian el
  orden; `disputeToAnswer` solo para quien debe contestar, y nunca fuera de plazo.
- **Reglas de la app:** los tres grupos y la siguiente acción para cada estado y cada papel; el precio con y sin servicio elegido.
- **Navegador (móvil y escritorio):** de la portada a los resultados en un paso, con el error del código postal y sin que este salga en la dirección; denunciar una ficha y una
  valoración sin cuenta desde el menú, también con teclado; pagar, aceptar, valorar, cancelar, denunciar y bloquear desde su nuevo sitio;
  cambiar y quitar la foto desde el perfil; oferta con un servicio; galería en cuadrícula.
- **Los recorridos de hoy se adaptan en la misma PR que su pantalla.** Solo cambia cómo se llega a cada cosa; lo que comprueban, no.
- **A mano:** 360, 390, 1280, 1920 y 2560 px, con datos y sin ellos, letra grande, axe, sin JavaScript y Android en el emulador. Se miden el alto de la cuenta y de la reserva
  terminada, y el tiempo de la ficha, igual que antes.
- **Con personas:** cinco que no conozcan la app. La organiza el product owner.

## Riesgos

- **Algo queda escondido.** Denunciar pasa a dos toques. El texto del botón lo dice y las pruebas recorren cada función antigua.
- **La búsqueda pesa más** por las fotos de casa. Son las pequeñas, y solo se cargan las que están a la vista. Se mide antes y después.
- **Cambian muchas pruebas.** Por eso va pantalla a pantalla, y un recorrido se adapta pero no se borra.
- **Sin ver en un iPhone.** No hay Mac ni cuenta de Apple; queda para la 012.
