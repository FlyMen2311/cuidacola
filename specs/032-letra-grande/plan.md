# Plan 032: Se lee bien con la letra grande

Estado: **aprobado el 2026-12-22** por el product owner.

## Decisiones

- **D1. El total:** el plegable del precio (`fold.tsx`) sube 10 px sobre su etiqueta contando con el hueco de su zona de toque. Con
  dos líneas ese hueco no existe. Pasa a ser un relleno fijo arriba, que siempre está, y la zona de toque sigue en 44 px.
- **D2. Las filas de la cuenta:** el valor de la derecha baja debajo del nombre cuando no caben los dos, como ya hace en el
  ordenador (`row.tsx`).
- **D3. Texto centrado:** `Button`, los mensajes sugeridos del chat y el mes del calendario llevan `text-center`.

## Constitución

- **IV. Se prueba lo que puede hacer daño:** `narrow.spec.js`, escrita antes, mide a 320 px las pantallas principales.
- **Accesibilidad WCAG 2.2 AA:** criterios 1.4.4 (cambio de tamaño del texto) y 1.4.10 (reajuste a 320 px).
- Sin cambios en la API ni en la base de datos, y sin dependencias nuevas.
