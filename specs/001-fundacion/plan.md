# Plan 001

Stack y estructura: `docs/arquitectura.md`.

## Comprobación de constitución

- III: el módulo `health` sirve de ejemplo hexagonal y dependency-cruiser vigila la regla.
- VI: la portada usa `packages/design-tokens`. Excepción temporal: textos sin archivo de traducción
  hasta la spec 002 (la portada aún no es funcional).
- IX: sin ORM, sin autenticación y sin almacenamiento todavía.
- X: `mise.toml`, lockfile e imágenes etiquetadas.

## Decisiones

- Web exportada como estática y servida con nginx. El SSR se activa en la spec 005.
