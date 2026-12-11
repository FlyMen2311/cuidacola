# Spec 001: Fundación

**Rama**: `main` (arranque del repositorio) · **Fecha**: 2026-12-11 · **Estado**: aprobada (2026-12-11)

## Historias

1. (P1) Como desarrollador, arranco web, API, base de datos y correo con una sola orden.
2. (P1) Como visitante, abro la app en web o móvil y veo una portada con las dos opciones: buscar cuidador o cuidar.
3. (P2) Como equipo, cada cambio se valida automáticamente.

## Requisitos

- FR-001: la API expone `GET /v1/health`, que responde 200 con la base de datos disponible y 503 si no.
- FR-002: la portada muestra las dos opciones usando solo tokens de diseño.
- FR-003: `compose.yaml` levanta db, mail, api y web con comprobaciones de salud.
- FR-004: la CI ejecuta lint, tipos, arquitectura, tests, build e imágenes.

## Criterios de éxito

- SC-001: desde un clon limpio, el entorno arranca en menos de 10 minutos siguiendo `docs/instalacion.md`.
- SC-002: `pnpm check` pasa sin errores.

## Fuera de alcance

Registro, datos de negocio, pagos. Las opciones de la portada todavía no navegan.
