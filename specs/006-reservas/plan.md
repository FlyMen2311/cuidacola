# Plan de la spec 006: Reservas

Estado: **aprobado el 2026-12-19** por el product owner, con lo que propone al final.
Es un plan **retrospectivo**: la spec se hizo sin plan el 2026-12-11 y
este documento describe, leído del código el 2026-12-19, cómo se construyó y dónde cumple o no la constitución. No cambia nada.

## Decisiones

**D1. Un módulo hexagonal `bookings`.** `domain/booking.ts` guarda las reglas sin base de datos ni reloj propio: los días que cuenta
cada servicio (`daysOf`), qué se puede pedir (`requestProblem`), si queda sitio noche a noche (`hasRoom`), el estado que se enseña
según la fecha (`shownStatus`) y qué puede hacer cada parte (`choices`). `application/bookings.ts` las aplica y
`adapters/` las guarda (Drizzle), las expone (`/v1/bookings`) y avisa por correo.

**D2. Cuatro estados guardados, el resto se deduce de la fecha** (FR-008). La tabla solo guarda pendiente, aceptada, rechazada o
cancelada. «Caducada» y «terminada» se calculan al leer con el día de Madrid (`today()`), así nadie tiene que cambiarlas a su hora.
La 008 añadió después «esperando pago».

**D3. El precio lo calcula el servidor y se guarda** (FR-002): precio por unidad y total se escriben en la reserva al pedirla. Si el
cuidador cambia después sus precios, la reserva no cambia. La API rechaza un total enviado por el cliente.

**D4. Las mascotas se copian a la reserva** (`booking.pets`, en JSON), tal como estaban al pedirla, sin la foto.

**D5. Lo que puede pasar a la vez se decide dentro de una transacción con bloqueo.**

- Al pedir, se bloquea a quien pide y, dentro, se comprueba que no haya otra solicitud pendiente para el mismo cuidador y días
  y que no tenga ya 10 pendientes (FR-007).
- Al aceptar, cancelar o rechazar, se bloquea siempre primero al cuidador (el mismo orden en todo el código evita bloqueos
  cruzados) y se vuelve a comprobar el sitio con las reservas aceptadas de ese momento (FR-006).

**D6. Lo de otra persona no existe**: toda lectura filtra por quien participa; una reserva ajena da `404`.

**D7. Correo sin esperar.** Cada aviso (FR historia 4) se manda después de guardar el cambio y sin esperar al correo: si el correo
falla, queda en el registro de errores y la reserva sigue hecha.

**D8. Pantallas**: pedir desde la ficha con un calendario propio (`app/book.tsx`), «Mis reservas» (`app/(tabs)/bookings.tsx`) y el
detalle (`app/bookings/[id].tsx`), con estados de carga, vacío y error.

## Lo que cambió después

- **Cancelar ya no es libre** (decisión de la spec): la 010 puso plazos y devoluciones.
- **Borrar una cuenta**: con pagos, la reserva se conserva anonimizada por lo que exige la ley (002 T023) y, desde la 022, la base de
  datos no deja borrar una reserva con pago. La frase de la spec «la otra parte deja de ver la reserva» solo vale para reservas sin
  pago.

## Cómo cumple la constitución

- **I. La spec va primero:** aprobada por la autorización general del 2026-12-11, que la constitución actual ya no admite, y sin plan
  hasta este.
- **III. Hexagonal:** sí (D1).
- **IV. Probar lo que puede hacer daño:** reglas en `domain/booking.spec.ts` (noches y días, el día de Madrid, sitio noche a noche,
  cambios con el tiempo, quién puede hacer qué); integración en `test/booking.e2e.spec.ts` (de pedir a aceptar con avisos, ajena da
  404, lo que no se puede reservar, una sola solicitud aunque lleguen dos a la vez, nunca más animales que sitio aunque se acepten a
  la vez, datos descargados y borrado); recorrido de navegador en `e2e/tests/bookings.spec.js`.
- **VII. Privacidad:** el cuidador no recibe teléfono ni correo, y en su descarga de datos no salen las mascotas de quien pidió.

## Huecos encontrados al escribir este plan

- **El límite de 10 solicitudes pendientes (FR-007) no tiene prueba.** El código lo comprueba dentro de la transacción (D5), pero
  ningún test pide la undécima.
- **Reservarse a sí mismo (FR-007) tampoco tiene prueba.** El código lo trata como un cuidador que no existe.

Si se aprueba, propongo cerrar los dos con una prueba de integración cada uno, en una tarea nueva (T006) de esta spec.
