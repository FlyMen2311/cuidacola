# Tareas 025: Acabado

Cada tarea es una PR. Primero su prueba, vista fallar; después el código.

- [x] T001 Maqueta en la página de la spec: reserva, pedir una reserva, ficha del cuidador, tarjeta de búsqueda, portada y chat
      vacío, a 390 y 1440 px, con fotos reales, y la comparación con Rover y Airbnb. Aprobación del product owner.

## Historia 1: Fotos de verdad (P1)

- [x] T002 [US1] `e2e/demo/seed.mjs` y `pnpm demo` (D1), con las fotos en `e2e/demo/photos/` y `CREDITS.md`. Prueba: con la
      API en `localhost` crea los seis cuidadores con fotos; con otra dirección se niega sin tocar nada.

## Historia 2: La reserva de un vistazo (P1)

- [x] T003 [US2] Filas con icono y etiqueta del estado del dinero en la reserva (D2). Prueba: servicio, fechas, mascota y total con
      su etiqueta; «Pago retenido» como etiqueta; una fila por mascota.
- [x] T004 [US2] Resumen al pedir una reserva en el ordenador (D2). Prueba: sin días dice «Elige los días» y el botón está
      inactivo; al elegirlos sale el total; en el móvil el formulario sigue como hoy.

## Historia 3: La ficha del cuidador (P1)

- [x] T005 [US3] Cabecera de la ficha (D3). Prueba: la foto queda a la izquierda del nombre y monta sobre la banda, en móvil y
      ordenador.

## Historia 4: Orden (P2)

- [x] T006 [US4] `Actions`, `--text-display` y su uso (D4). Prueba: en el ordenador ningún botón principal de las pantallas de
      la spec mide más de 360 px (SC-2) y el título de página mide 32 px.
- [x] T007 [US4] Tarjeta de búsqueda, garantías de la portada y correo de la cuenta (D4). Prueba: el nombre es más grande que el
      precio; cada garantía tiene su icono; el correo ocupa una línea. Hecho: el precio va al pie de la tarjeta, como en la maqueta;
      los pasos de «Cómo funciona» llevan cada uno su icono en un círculo cálido (la maqueta ponía una foto por paso, pero las fotos
      reales son solo de los datos de demostración); la entrada usa los mismos iconos en sus garantías.

## Historia 5: Chat vacío (P3)

- [x] T008 [US5] Chat vacío (D5). Prueba: tocar un primer mensaje lo pone en el cuadro sin enviarlo; el aviso va en su tarjeta.
      Hecho: con la cara de la otra persona y «Saluda a …», como en la maqueta; los primeros mensajes cambian según quien escribe
      (dueño o cuidador). De paso: el resumen de la reserva arriba del chat en el móvil se llamaba «Reserva» y no decía lo que
      enseña (axe, nombre y texto visible distintos); ahora se llama por lo que enseña.

## Cierre

- [ ] T009 Capturas de antes y después (SC-1) en la página de la maqueta, recorrido completo de navegador, axe sin fallos (SC-3),
      `docs/diseno.md`, roadmap y `HANDOFF.md`.
