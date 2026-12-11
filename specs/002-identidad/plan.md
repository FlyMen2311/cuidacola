# Plan 002: Identidad y perfiles

Spec: `spec.md` · Decisiones: `research.md` · Datos: `data-model.md` · API: `contracts/api.md`

## Estructura

```
apps/api/src/
  modules/identity/   Better Auth, guard de sesión, puerto Mailer
  modules/profiles/   domain, application, adapters (reglas de visibilidad y borrado)
  database/           Drizzle y migraciones
apps/app/src/
  app/(auth)/         entrar, registrarse, recuperar
  app/(app)/          perfil, ajustes de cuenta
  features/auth/      cliente y formularios
  i18n/               es.json
packages/api-client/  generado desde OpenAPI
```

## Comprobación de constitución

- III: `profiles` es hexagonal porque tiene reglas (visibilidad, mayoría de edad, borrado).
- IV: primero los tests de la vista pública, del guard y del borrado; integración con PostgreSQL real.
- V: rutas `/v1`, OpenAPI y cliente generado; la CI falla si el cliente está desactualizado.
- VII: sin datos privados en la vista pública; límites de intentos; secretos por variables de entorno.
- VIII: una sola app. Lo específico: SecureStore en móvil y botón de Apple en iOS.
- IX: Garage entra solo en la última fase, cuando la foto lo necesita.
- Incluye revisión de seguridad antes de integrar.

## Entregas (una PR cada una)

1. Base de datos, cuenta con email y verificación.
2. Perfil, vista pública y modo cuidador.
3. Borrado y descarga de datos.
4. Foto de perfil.
5. Google y Apple, cuando existan las credenciales.
