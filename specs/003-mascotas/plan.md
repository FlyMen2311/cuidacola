# Plan de la spec 003: Mascotas

Estado: **aprobado el 2026-12-19** por el product owner, con lo que propone al final.
Es un plan **retrospectivo**: la spec se hizo sin plan el 2026-12-11 y
este documento describe, leído del código el 2026-12-19, cómo se construyó y dónde cumple o no la constitución. No cambia nada.

## Decisiones

**D1. Un módulo hexagonal `pets`.** Hay reglas (el tamaño solo en perros, el año de nacimiento posible, el límite de 20), así que
sigue el principio III: `domain/pet.ts` (las reglas y `tidy`, que recorta los textos y quita el tamaño a lo que no es perro),
`application/pets.ts` (los casos de uso) y `adapters/` (controlador, esquemas Zod y repositorio de Drizzle).

**D2. Lo de otra persona no existe.** Todo método del puerto `PetRepository` recibe al dueño y filtra por él: una mascota ajena da
`404`, no `403`, para no decir que existe (historia 3).

**D3. El límite de 20 no se salta con peticiones a la vez** (FR-002). Al añadir, el repositorio bloquea la fila del dueño
(`for update`) antes de contar sus mascotas, en una transacción.

**D4. Las fotos van por el módulo `media`** (FR-004, T001). `PhotoLibrary` recorta la foto al cuadrado, la reorienta, la guarda en
WebP sin metadatos y le da un nombre aleatorio. Al cambiarla, se borra la anterior; si la mascota no existe, se borra la nueva. Lo que
falle al borrar lo recoge la limpieza de la 021.

**D5. Datos y borrado** (historia 4). `pet` cuelga del usuario con `ON DELETE CASCADE`, así que se va con la cuenta; sus fotos se
borran del almacén en el mismo borrado. La descarga de datos incluye las mascotas. En una reserva, la 006 guarda una copia de las
mascotas tal como eran (`booking.pets`), que no cambia si después se editan.

**D6. Pantallas.** `app/pets.tsx` (lista) y `app/pet.tsx` (ficha), con los estados de carga, vacío y error de
`components/states`.

## Cómo cumple la constitución

- **I. La spec va primero:** la spec se aprobó por la autorización general del 2026-12-11, que la constitución actual ya no admite,
  y no tuvo plan hasta este. Queda como está: la funcionalidad está hecha y nadie ha pedido cambiarla.
- **III. Hexagonal:** sí (D1).
- **IV. Probar lo que puede hacer daño:** reglas en `domain/pet.spec.ts`; integración con Postgres y almacén reales en
  `test/photo.e2e.spec.ts` (solo el dueño, el límite de 20 con 23 peticiones a la vez, fotos que se van con la mascota o la cuenta,
  descarga de datos); recorrido de navegador en `e2e/tests/account.spec.js` (añadir una mascota con foto). Si los tests se
  escribieron antes que el código no se puede comprobar ahora.
- **V. Contratos:** `/v1/me/pets`, descritos en OpenAPI y validados con Zod (nombre de 1 a 40, notas hasta 1000).
- **VI. Bonito y sencillo:** estados de carga, vacío y error (D6).
- **VII. Privacidad:** las mascotas son privadas (D2), las fotos sin metadatos y con nombre aleatorio (D4), y se van con la cuenta (D5).

## Riesgos

- **El año de nacimiento se comprueba con el reloj del servidor** (`getFullYear`, sin zona horaria): el 31 de diciembre por la noche
  en España podría rechazar durante una hora el año que empieza. Es menor y no se ha visto.
