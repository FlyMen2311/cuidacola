# Correo saliente: comparación (T003)

Qué hace falta: enviar por SMTP (la API ya usa `SMTP_URL`, sin cambiar código), datos en la UE (FR-001),
SPF, DKIM y DMARC con nuestro dominio (T007) y solo correos de la app: verificación, contraseña, reservas,
chat y sanciones. Al principio serán unos cientos al mes.

Precios de reseñas de diciembre de 2026, no de las páginas oficiales: hay que mirarlos al crear la cuenta.

| Proveedor                    | Empresa y datos        | Gratis                 | Después                         | Notas                                                                          |
| ---------------------------- | ---------------------- | ---------------------- | ------------------------------- | ------------------------------------------------------------------------------ |
| Scaleway Transactional Email | Francia, servidores UE | 300 al mes             | unos 0,25 € por cada 1.000      | Mismo proveedor y factura que la base de datos y las fotos. Solo transaccional |
| Brevo                        | Francia, servidores UE | 300 al día             | desde unos 9 € al mes por 5.000 | El límite gratis se comparte con boletines, si algún día se envían             |
| Amazon SES (región de París) | EE. UU., servidores UE | no para cuentas nuevas | 0,10–0,16 $ por cada 1.000      | Lo más barato a gran volumen, pero empresa de EE. UU. (CLOUD Act)              |

Ninguno de los tres **recibe** correo. El buzón de `MAIL_FROM` (quien pide revisar una sanción contesta a ese
correo) va aparte: el que dé el registrador del dominio, o un servicio de correo europeo (Infomaniak, Proton,
OVHcloud). Enviar con uno y recibir con otro es normal: SPF admite los dos.

## Recomendación

**Scaleway Transactional Email**: empresa y servidores en la UE, el mismo proveedor que ya elegimos para la
base de datos y las fotos (una cuenta y una factura menos), y con nuestro volumen cuesta casi nada. Si al
crear la cuenta pidiera una revisión larga o el envío de prueba cayera en spam (T007), Brevo es el plan B y
solo cambia `SMTP_URL`.

Lo que decides tú: el proveedor y el buzón que recibe. Lo que hago yo después (T007): los registros DNS y el
envío de prueba.
