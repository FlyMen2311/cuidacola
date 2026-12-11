# 001 — Un solo repositorio (monorepo)

Estado: aceptada (2026-12-11).

## Decisión

App (Expo), API (NestJS), cliente generado, tokens de diseño y recorridos e2e viven en un único
repositorio gestionado con pnpm workspaces.

## Por qué

- El cliente de la API se genera desde la API: un cambio de endpoint y su uso en la app van en el mismo
  PR, y el CI falla si el cliente queda desactualizado.
- Los tokens de diseño los comparten la app y cualquier web futura.
- Un equipo pequeño evita así coordinar versiones entre repositorios.

## Qué cuesta

- El CI crece con el proyecto: hoy ejecuta todo en cada PR. Se tratará más adelante filtrando por
  carpetas cambiadas, si el tiempo (unos 5 minutos) deja de ser razonable.
- Las dependencias se comparten; una subida afecta a todos los paquetes.

## Cuándo reconsiderarla

Si API y app pasan a manos de equipos distintos con ritmos de publicación independientes.
