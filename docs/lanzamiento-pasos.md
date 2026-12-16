# Lanzamiento: tus pasos y qué me pasas

Spec 012, tareas T001 a T003. Son las cuentas y compras que solo puede hacer el product owner. Con ellas hechas,
el resto (servidor, base de datos, correo, copias, avisos) lo configuro yo con los accesos que me des.
**Nunca me pases contraseñas ni claves por el chat ni las subas al repositorio**: van en el gestor de secretos del
servidor o en tu gestor de contraseñas, y yo te indico dónde pegarlas.

## Orden recomendado

| Paso | Qué haces                                                                                                                                                                | Qué me dices después                        | Desbloquea       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- | ---------------- |
| 1    | Comprobar la marca «Cuidacola» en OEPM y EUIPO (pendiente desde el 2026-12-11) y decidir el nombre definitivo                                                            | «Nombre confirmado» o el nombre nuevo       | T001             |
| 2    | Comprar el dominio (`cuidacola.com` figuraba libre el 2026-12-12; otras terminaciones sin verificar)                                                                     | El dominio y dónde está el DNS              | T001, T007, T014 |
| 3    | Crear la cuenta de Hetzner y contratar un servidor (el modelo más barato subió de precio el 2026-06-15)                                                                  | Región y modelo elegidos, y la dirección IP | T002, T004       |
| 4    | Crear la cuenta de Scaleway (misma región para base de datos y fotos: París o Ámsterdam)                                                                                 | La región elegida                           | T002, T005, T006 |
| 5    | Elegir proveedor de correo saliente con SPF, DKIM y DMARC: yo comparo opciones, tú decides y creas la cuenta. Decide también quién lee las respuestas a nuestros correos | El proveedor elegido                        | T003, T007       |

## Cómo me das acceso sin pasarme secretos

- **Hetzner:** crea un proyecto solo para Cuidacola y añade mi clave SSH pública al servidor (yo te la doy) en
  lugar de compartir la cuenta.
- **Scaleway:** crea un usuario de API con permisos solo sobre la base de datos y el almacén de este proyecto, y
  pega sus claves directamente en el gestor del servidor.
- **DNS:** o me dejas crear los registros que te indico, o los creas tú copiando lo que yo te dé.
- **Correo:** los registros SPF, DKIM y DMARC te los doy ya hechos para pegarlos en el DNS.

## Después de eso

Lo que no depende de ti y hago yo: T004 a T008 (servidor, base de datos, fotos, correo, secretos), la prueba de
despliegue y de vuelta atrás (T009, T010), la IP real del cliente (T011), las copias con restauración probada (T012),
los avisos (T013) y la revisión final de seguridad (T019).

Siguen siendo tuyas más adelante: Apple Developer y Google Play (T016), las claves de Stripe en modo real y los
textos legales con asesor (T017), y la pantalla de consentimiento de Google (T014).
