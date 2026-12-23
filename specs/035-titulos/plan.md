# Plan 035: Títulos que se reconocen

Estado: **aprobado el 2026-12-23** por el product owner.

## Decisiones

- **D1. El nivel lo pone la pieza:** `Text` con `accessibilityRole="header"` es de nivel 2 si no se dice otro. El título de cada
  página lo dice (`aria-level={1}`), en los sitios que ya lo pintan. Así una sección nueva sale bien sin acordarse.
- **D2. Las secciones que faltan** llevan `accessibilityRole="header"`. Los nombres y los precios, no (FR-002).

## Constitución

- **IV. Se prueba lo que puede hacer daño:** una prueba de navegador, escrita antes, recorre las pantallas principales: un solo
  título principal en cada una y las secciones de la historia 1 en el nivel 2.
- **Accesibilidad WCAG 2.2 AA:** criterio 1.3.1 (información y relaciones).
- Sin cambios en la API ni en la base de datos, y sin dependencias nuevas.
