# Roadmap de specs

| #   | Spec                     | Entrega                                                                                                                      | Estado    |
| --- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | --------- |
| 001 | Fundación                | Monorepo, API, app, contenedores, CI                                                                                         | Hecha     |
| 002 | Identidad y perfiles     | Registro (email, Google, Apple), perfil, borrado de cuenta, OpenAPI; faltan Apple, textos legales y un iPhone                | En curso  |
| 003 | Mascotas                 | Fichas de mascotas y fotos                                                                                                   | Hecha     |
| 004 | Perfil de cuidador       | Servicios, precios, disponibilidad                                                                                           | Hecha     |
| 005 | Búsqueda                 | Cercanía, filtros, mapa, perfiles públicos con SSR                                                                           | En curso  |
| 006 | Reservas                 | Solicitud, aceptación, estados, calendario                                                                                   | En curso  |
| 007 | Chat y avisos            | Mensajes y avisos por correo; el push espera las cuentas (ver pendientes)                                                    | Hecha     |
| 008 | Pagos retenidos          | Stripe Connect, liberación, reembolsos, comisión                                                                             | En curso  |
| 009 | Valoraciones y ranking   | Reseñas mutuas y orden de cuidadores                                                                                         | En curso  |
| 010 | Cancelaciones y disputas | Políticas, panel de administración, fotos de prueba                                                                          | En curso  |
| 011 | Confianza y seguridad    | Reportes, moderación, sanciones y revisión, bloqueo; verificación de identidad pendiente                                     | En curso  |
| 012 | Lanzamiento              | Hosting (Hetzner + Scaleway), copias, observabilidad, tiendas, legal; spec aprobada                                          | Pendiente |
| 013 | Rediseño visual          | Sistema de diseño, pantallas, movimiento y accesibilidad                                                                     | Hecha     |
| 014 | Web de escritorio        | Navegación, búsqueda con mapa, ficha y paneles para pantallas grandes                                                        | Hecha     |
| 015 | Pulido visual            | Segundo repaso de web y móvil: escritorio, tipografía, formularios                                                           | Hecha     |
| 016 | Sustituto y respuestas   | Sustitutos cuando cancela el cuidador; respuesta a valoraciones, que se puede denunciar y que el equipo oculta con motivo    | Hecha     |
| 017 | Denunciar valoraciones   | Denunciar una valoración: el equipo la mantiene, oculta el comentario o la retira con su nota; cómo funcionan, explicado     | Hecha     |
| 018 | Denunciar perfiles       | Denunciar una ficha de cuidador: el equipo la mantiene, retira la foto, la oculta hasta que se corrija o suspende la cuenta  | Hecha     |
| 019 | Galería del cuidador     | Hasta 8 fotos de la casa y de cómo cuida en la ficha pública, que se pueden denunciar                                        | Hecha     |
| 020 | Pantallas más simples    | Portada con buscador, tarjetas con la casa, reservas con una sola acción y cuenta como lista; falta la prueba con 5 personas | Hecha     |
| 021 | Fotos que nadie usa      | Limpieza periódica de los archivos del almacén que ya no usa nadie, por privacidad y coste; falta el ensayo en producción    | Hecha     |
| 022 | Libro mayor del dinero   | Cada movimiento de dinero como asiento que nadie puede cambiar ni borrar, y comprobación diaria                              | Hecha     |
| 023 | Pantallas grandes        | La cuenta en el ordenador con su menú a la vista, como Reservas, y el contenido alineado con la barra de arriba              | Hecha     |
| 024 | La cuenta a lo ancho     | En el ordenador, las mascotas en cuadrícula, los formularios con su vista previa al lado, y nada acaba a medias              | Hecha     |
| 025 | Acabado                  | Fotos de verdad, la reserva de un vistazo, la ficha alrededor de la foto y cada pantalla con un orden claro                  | Hecha     |
| 026 | Formularios del móvil    | Mascota, oferta y perfil en tarjetas por partes también en el móvil; perfil ordenado en el ordenador                         | Hecha     |
| 027 | Movimiento               | Ocho animaciones cortas donde pasa algo: chat, estrellas, elegir, «Guardado», total, estado, fotos y estados vacíos          | Hecha     |
| 028 | Quién levanta            | Levantar una suspensión pide un motivo y guarda quién lo hizo, en un registro que no se puede cambiar                        | Hecha     |
| 029 | Formularios que ayudan   | Al guardar con algo mal te lleva al campo y te avisa; código postal y municipio se rellenan solos                            | Hecha     |
| 030 | Panel ordenado           | El panel del equipo usa todo el ancho, con las pestañas en una fila, y sus listas se oyen como se ven                        | Hecha     |
| 031 | Calendario que se oye    | Un lector de pantalla dice en la web qué días has elegido, el mes y la pestaña abierta                                       | Hecha     |
| 032 | Letra grande             | Con la letra grande o un móvil estrecho nada se monta ni se parte mal                                                        | Hecha     |
| 033 | Sin conexión             | Si falla la conexión no se pierde lo escrito y se dice qué ha fallado                                                        | Hecha     |
| 034 | Pregunta que se oye      | En la web, un lector de pantalla oye lo que se pregunta antes de cancelar, bloquear o borrar                                 | Hecha     |
| 035 | Títulos                  | En la web, un lector de pantalla puede saltar de sección en sección                                                          | Hecha     |
| 036 | Directo a la reserva     | Quien pulsa «Pedir reserva» sin haber entrado llega a la reserva, también si crea la cuenta                                  | Hecha     |
| 037 | Revisa tu correo         | Al crear la cuenta se puede pedir otra vez el correo de confirmación o corregir la dirección                                 | Hecha     |
| 038 | Contraseña olvidada      | Se puede pedir otra vez el enlace, y al cambiar la contraseña se sigue hacia la reserva                                      | Hecha     |
| 039 | Salir sin perfil         | Quien aún no ha completado su perfil puede cerrar sesión y llegar a sus datos                                                | Hecha     |
| 040 | Ya tienes cuenta         | El correo a quien se registra dos veces lleva enlaces para entrar y para recuperar la contraseña                             | Hecha     |
| 041 | Apareces o no            | Un cuidador sabe si sale en las búsquedas y, si no, qué le falta                                                             | Hecha     |
| 042 | Nada se mueve            | Los botones se quedan en su sitio mientras carga la página                                                                   | Hecha     |
| 043 | Antes de responder       | Lo que cobrará el cuidador, hasta cuándo se puede responder y el día de la semana                                            | Hecha     |
| 044 | Correos claros           | Cada correo dice de qué reserva habla, y el cuidador recibe uno cuando está pagada                                           | Hecha     |
| 045 | Sin respuesta            | Recordar al cuidador que responda y avisar al dueño si su solicitud caduca                                                   | Hecha     |
| 046 | Cuidado terminado        | Invitar a valorar al terminar y avisar al cuidador cuando se le envía el dinero                                              | Hecha     |
| 047 | Correos de disputas      | Los correos de una disputa dicen de qué reserva hablan y con quién                                                           | Hecha     |
| 048 | Suspensión levantada     | Avisar por correo a quien se le levanta una suspensión de que ya puede entrar                                                | Hecha     |
| 049 | Hazte cuidador           | «Hazte cuidador» lleva a una pantalla para serlo, y de ahí a la oferta                                                       | Aprobada  |

Pendientes que dependen de cuentas o decisiones externas:

- Entrar con Google (002): credenciales de Google Cloud; pasos en `specs/002-identidad/google.md`.
- Entrar con Apple (002 T016b): cuenta de Apple Developer. La App Store la exige si la app de iOS ofrece Google.
- Pagos reales (008): claves de prueba de Stripe Connect.
- Push (007): cuentas de Expo, Firebase y Apple.
- Verificación de identidad (011 T003): proveedor, probablemente de pago.
- Textos legales (002 T017): asesor legal.

## Decisiones aprobadas (2026-12-11)

1. Nombre: Cuidacola (elegido el 2026-12-11; falta comprobar marca en OEPM y EUIPO y registrar el dominio).
2. Comisión de la plataforma: 15 %.
3. Servicios del MVP: alojamiento en casa del cuidador, visitas a domicilio y paseos.
4. Mercado inicial: España, EUR.
