# Plan 004

- Módulo `sitters` (hexagonal): dominio con las reglas, un caso de uso y un puerto de repositorio.
- Tabla `sitter_offer`, una por persona, borrada en cascada. Precios en céntimos.
- `GET/PUT /v1/me/sitter-offer` y `GET /v1/sitters/{id}`.
- App: pantalla `/sitter` y resumen en la tarjeta de cuidador de «Tu perfil».

## Constitución

Dominio puro y probado primero; lo público se construye campo a campo; sin datos de contacto.
