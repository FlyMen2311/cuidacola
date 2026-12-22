# Plan 031: Un calendario que se oye

Estado: **aprobado el 2026-12-22** por el product owner.

## Decisiones

- **D1. Los días:** son botones, así que en la web llevan `aria-pressed`. La app sigue con `accessibilityState`, que la web ignora.
- **D2. El mes:** su nombre pasa a ser una zona que se anuncia al cambiar (`aria-live="polite"`).
- **D3. La barra de abajo:** `aria-selected` en cada pestaña, como ya hace el panel (030).

## Constitución

- **IV. Se prueba lo que puede hacer daño:** la prueba de navegador se escribe antes y lee los estados que oye un lector.
- **Accesibilidad WCAG 2.2 AA:** criterios 4.1.2 (nombre, función y valor) y 4.1.3 (mensajes de estado).
- Sin cambios en la API ni en la base de datos, y sin dependencias nuevas.
