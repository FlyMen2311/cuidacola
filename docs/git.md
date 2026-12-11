# Flujo de git

`main` siempre desplegable. Todo cambio entra por pull request.

1. Rama corta desde `main`: `NNN-nombre` (spec), `feat/…`, `fix/…`, `chore/…`, `docs/…`.
2. Commits [Conventional Commits](https://www.conventionalcommits.org): `feat(api): add booking state machine`.
3. PR pequeña; el título sigue la misma convención porque será el commit en `main`.
4. CI en verde y revisión.
5. «Squash and merge». La rama se borra sola.

## Por spec

Una PR con la spec (se aprueba antes de implementar) y una o varias con la implementación.

## Protecciones

Los hooks (`lefthook`) comprueban formato, secretos y mensaje, e impiden empujar a `main`.
Se pueden saltar: GitHub no permite proteger ramas en repositorios privados del plan gratuito.
Con GitHub Pro se activará la protección en el servidor.
