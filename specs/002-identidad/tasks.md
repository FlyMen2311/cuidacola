# Tareas 002

## PR 1: cuenta con email (US1)

- [x] T001 Drizzle, migraciones y servicio de migración en `compose.yaml`
- [x] T002 Testcontainers y primer test de integración
- [x] T003 Tests de registro, verificación, login, recuperación y respuesta que no revela cuentas
- [x] T004 Better Auth en `identity`, `Mailer` SMTP, límites y contraseñas filtradas
- [x] T005 Consentimientos y mayoría de edad (FR-003)
- [x] T006 i18n, componentes `Button`, `Input` y `FormField`
- [x] T007 Pantallas de entrar, registrarse y recuperar; sesión persistente; la portada navega
- [x] T008 Test de extremo a extremo web del registro (Playwright, leyendo el correo en Mailpit)

## PR 2: perfil (US2, US3)

- [x] T009 Tests de dominio de la vista pública (SC-003)
- [x] T010 Módulo `profiles` y validación con Zod
- [x] T011 OpenAPI y `packages/api-client`, comprobado en CI
- [x] T012 Pantallas de alta de perfil, mi perfil y modo cuidador (FR-002)

## PR 3: mis datos (US4)

- [x] T013 Tests de borrado y exportación
- [x] T014 Endpoints y pantalla de ajustes

## PR 4: foto

- [x] T015 Garage en `compose.yaml`, puerto de almacenamiento, subida por la API con recorte y sin metadatos

## PR 5: acceso social (bloqueada por credenciales)

- [x] T016 Google: botón en entrar y registrar, consentimiento explícito en la primera vez (`PUT /v1/me/consent`,
      `CONSENT_REQUIRED` en el resto), vinculación solo con correo verificado, elección «busco cuidador / quiero
      cuidar / las dos» al crear el perfil. Probado con la API real y cuentas sin consentimiento; el viaje real con
      Google espera a las credenciales (`google.md`).
- [ ] T016b Apple (cuenta de pago). Obligatoria en la App Store si la app iOS ofrece Google.

## Pendiente de la PR 1 antes de publicar

- [ ] T017 Textos de términos y privacidad, y enlaces desde el registro (necesita asesor legal)
- [x] T018 En producción: confiar en la IP del proxy (`TRUST_PROXY`) y guardar los límites de intentos en la base de datos
- [x] T019 En móvil, abrir la app ya con sesión desde el enlace de verificación (hoy hay que entrar a mano).
      El navegador no puede pasar su cookie a la app, así que el servidor (plugin de Expo de Better Auth) devuelve a la
      persona a `cuidacola:///account?cookie=…` y la app la guarda al abrirse (`+native-intent.tsx`, `adopt-session.ts`).
      Seguridad: otra app o web puede abrir cualquier `cuidacola://`, y si se creyera esa cookie, una web podría meter a la
      víctima en la cuenta del atacante. Por eso al registrarse la app guarda un código de un solo uso (1 hora) y mete
      una copia en el enlace; solo se acepta la sesión de un enlace que lo devuelva (`session-link.ts`, con pruebas). Si se
      verifica en otro aparato, o falla el almacén, se entra a mano como antes. Pendiente de probar en un móvil real
      (T020: el redireccionamiento del navegador a un esquema propio varía) y del enlace universal, que pide un dominio.
- [ ] T020 Probar en un Android y un iPhone reales (probado ya en un Android virtual; falta iPhone, que exige un Mac o un teléfono)
- [x] T021 Poner tiempo límite a la consulta de contraseñas filtradas: el complemento de Better Auth no tiene y puede dejar colgado el registro o el cambio de contraseña
- [x] T022 En producción: limitar las peticiones también en la API propia, no solo en la de acceso (por dirección, en la base de datos; más estricto en subidas y en el enlace de revisión)
- [x] T023 Con reservas y pagos (007 en adelante): el borrado debe conservar lo que obligue la ley, sin más datos de los necesarios.
      Se bloquea (409) mientras haya dinero retenido (`MONEY_HELD`) o una solicitud sin responder o una reserva por llegar
      (`OPEN_BOOKING`). Al borrar, las reservas con pago o disputa pasan a una cuenta anónima propia («Cuenta eliminada»,
      `deleted_at`, correo `@deleted.invalid`) con las fechas, los importes y las decisiones; se quitan sus animales, su
      mensaje, sus mensajes de chat, sus reseñas, su versión de la disputa y sus fotos de prueba (también del almacén).
      Las demás reservas se borran. Pendiente de la asesoría legal (T017): cuánto tiempo se conserva lo guardado.
