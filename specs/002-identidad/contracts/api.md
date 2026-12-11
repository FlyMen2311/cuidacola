# Contrato 002

| Método y ruta              | Sesión               | Respuesta                                                                |
| -------------------------- | -------------------- | ------------------------------------------------------------------------ |
| `/v1/auth/*`               | según caso           | Better Auth: registro, login, verificación, recuperación, social, cierre |
| `GET /v1/me`               | sí                   | cuenta, perfil propio y su vista pública                                 |
| `PUT /v1/me/profile`       | sí                   | perfil guardado                                                          |
| `POST /v1/me/photo-upload` | sí                   | URL firmada (imagen, máximo 5 MB)                                        |
| `PUT /v1/me/sitter`        | sí, email verificado | activa o desactiva el modo cuidador (`{ enabled }`)                      |
| `GET /v1/me/export`        | sí                   | JSON con mis datos                                                       |
| `DELETE /v1/me`            | sí, reciente         | 204                                                                      |
| `GET /v1/profiles/{id}`    | no                   | vista pública                                                            |

Errores en formato `application/problem+json`. 401 sin sesión, 403 sin permiso, 422 datos no válidos.
La fuente de verdad pasa a ser el OpenAPI generado en cuanto exista.
