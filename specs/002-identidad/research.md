# Investigación 002

| Tema                  | Decisión                                                                      | Motivo                                                            | Descartado                                   |
| --------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------- |
| Autenticación         | Better Auth 1.7 con plugin Expo y adaptador Drizzle                           | Email, Google, Apple, vinculación, límites y borrado ya resueltos | Escribirla a mano; Clerk                     |
| Contraseñas filtradas | Plugin `haveIBeenPwned`                                                       | Cumple FR-001 sin enviar la contraseña                            | Lista propia                                 |
| Sesión                | Cookie `HttpOnly` en web; SecureStore en móvil                                | Ningún token accesible a scripts en web                           | JWT en `localStorage`                        |
| Validación y OpenAPI  | `StandardSchemaValidationPipe` de Nest 12 + Zod 4 + `standardSchemaConverter` | Nativo, sin intermediarios                                        | `nestjs-zod`: no admite `@nestjs/swagger` 12 |
| Cliente de API        | `@hey-api/openapi-ts` en `packages/api-client`                                | Tipos generados del contrato                                      | Tipos escritos a mano                        |
| Persistencia          | Drizzle 0.45 con migraciones SQL versionadas                                  | Ver arquitectura                                                  | 1.0 aún no es estable                        |
| Correo                | SMTP (Mailpit en local) tras un puerto `Mailer`                               | El proveedor de producción se decide en la 012                    |                                              |
| Fotos                 | Garage (S3); la subida pasa por la API, que recorta y quita metadatos         | La ubicación GPS de una foto delataría el domicilio               | URL firmada (guardaría el original) y BD     |
| Integración           | Testcontainers con PostgreSQL real                                            | Constitución IV                                                   | SQLite o dobles                              |

## Por comprobar al implementar

- Montaje del manejador de Better Auth sobre Fastify bajo `/v1/auth`.
- Que el cliente de Better Auth para Expo funcione con la exportación web estática.
