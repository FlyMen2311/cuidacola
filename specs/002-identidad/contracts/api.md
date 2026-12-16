# Contrato 002

| Método y ruta          | Sesión               | Respuesta                                                                |
| ---------------------- | -------------------- | ------------------------------------------------------------------------ |
| `/v1/auth/*`           | según caso           | Better Auth: registro, login, verificación, recuperación, social, cierre |
| `GET /v1/me`           | sí                   | cuenta, perfil propio y su vista pública                                 |
| `PUT /v1/me/profile`   | sí                   | perfil guardado                                                          |
| `PUT /v1/me/photo`     | sí, con perfil       | cuerpo JPG, PNG o WebP de hasta 5 MB; devuelve `{ photo }`               |
| `DELETE /v1/me/photo`  | sí                   | 204                                                                      |
| `GET /v1/photos/{key}` | no                   | la foto en WebP de 512 × 512                                             |
| `PUT /v1/me/sitter`    | sí, email verificado | activa o desactiva el modo cuidador (`{ enabled }`)                      |
| `GET /v1/me/export`    | sí                   | JSON con mis datos                                                       |
| `DELETE /v1/me`        | sí, reciente         | 204                                                                      |

Errores en formato `application/problem+json`. 401 sin sesión, 403 sin permiso, 422 datos no válidos.
La fuente de verdad pasa a ser el OpenAPI generado en cuanto exista.

`GET /v1/profiles/{id}` se retiró el 2026-12-16: enseñaba el nombre, la ciudad y la foto de cualquiera sin iniciar sesión, la app
no la usaba y aún no hay versiones publicadas que puedan pedirla.
