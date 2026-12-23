# Plan 030: Un panel que aprovecha la pantalla

Estado: **aprobado el 2026-12-22** por el product owner.

## Decisiones

- **D1. Un solo marco:** la fila de lista y caso está copiada en `workspace.tsx`, `reports.tsx`, `appeals.tsx` y
  `queue-workspace.tsx`. Pasa a una pieza, `AdminFrame`, con las pestañas encima, la lista a la izquierda (400 px) y el caso.
- **D2. El caso sin tope:** `file-pane.tsx` pierde su `max-w-2xl`; el ancho lo pone el marco (`max-w-page`).
- **D3. Botones:** la misma regla de la 025 que usan los formularios, sin una variante nueva.
- **D4. Nombres accesibles:** se quita el nombre puesto a mano y se lee el texto de la tarjeta. En los cuidadores propuestos,
  «Pedir reserva» pasa a ser la pista (`accessibilityHint`).

## Constitución

- **IV. Se prueba lo que puede hacer daño:** las pruebas se escriben antes. Los recorridos del panel que ya existen no cambian.
- **Accesibilidad WCAG 2.2 AA:** criterio 2.5.3, el nombre contiene el texto que se ve.
- Sin cambios en la API ni en la base de datos, y sin dependencias nuevas.
