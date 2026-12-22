# Arquitectura

## Stack

| Capa                   | Elección                                                                              | Por qué                                                                       | Descartado                                                |
| ---------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------- |
| Apps web, iOS, Android | Expo SDK 58 (React Native 0.88) + Expo Router                                         | Un solo código; el web se renderiza en servidor (Node, `server.mjs`) para SEO | Flutter (web floja en SEO); Next.js + app aparte (dos UI) |
| Estilos                | Tailwind con Uniwind y tokens de `packages/design-tokens/theme.css`                   | Clases en los componentes, un solo sitio para colores y tipografía            | `StyleSheet` propio (se probó y se dejó)                  |
| API                    | NestJS 12 sobre Fastify, Node 24 LTS, TypeScript 6                                    | Módulos e inyección de dependencias encajan con hexagonal                     | Hono (habría que montar la estructura a mano)             |
| Contrato               | REST + OpenAPI, cliente generado                                                      | Apps antiguas siguen funcionando                                              | tRPC (acopla versiones de app y servidor)                 |
| Datos                  | PostgreSQL 18 + PostGIS, Drizzle                                                      | Búsqueda por cercanía; SQL tipado con geometría                               | Prisma (PostGIS limitado)                                 |
| Identidad              | Better Auth (email, Google, Apple)                                                    | Datos en nuestra base, integración con Expo                                   | Clerk (coste y datos fuera)                               |
| Pagos                  | Stripe Connect: cobros y transferencias separados                                     | Retener y liberar al terminar el cuidado                                      | Custodiar dinero (exige licencia de pagos)                |
| Tareas diferidas       | pg-boss (aún no instalado)                                                            | Liberaciones y caducidades sin Redis                                          | BullMQ                                                    |
| Fotos                  | S3 compatible (Garage en local)                                                       | MinIO está archivado                                                          | MinIO                                                     |
| Avisos / correo        | Correo (Mailpit en local); Expo Notifications (aún no instalado)                      |                                                                               |                                                           |
| Calidad                | Biome, Vitest, dependency-cruiser, Playwright (web); Maestro (móvil, aún sin pruebas) |                                                                               |                                                           |

Drizzle, Better Auth, Stripe, pg-boss y almacenamiento entran con la spec que los necesite, no antes.
TypeScript 7 existe, pero Expo y `@nestjs/swagger` todavía piden la 6.

## ¿Hexagonal?

Sí, de forma selectiva. Reservas, pagos y valoraciones tienen reglas que deben probarse sin base de datos
ni Stripe: ahí compensa. Un listado de razas no lo necesita. Ver principio III.

```
apps/api/src/modules/<contexto>/
  domain/        reglas puras
  application/   casos de uso y puertos
  adapters/      http, base de datos, proveedores
  <contexto>.module.ts
```

Contextos actuales: admin, blocks, bookings (con el chat), disputes, gallery, health, identity, media, moderation, payments, payouts,
pets, profile-reports, profiles, reports, reviews y sitters (con la búsqueda).

## Reserva y dinero

```
solicitada → aceptada → pagada (retenida) → en curso → terminada → [48 h] → liberada → valoraciones
     └ rechazada / caducada       └ cancelada (reembolso según política)   └ en disputa → resuelta
```

- Se cobra cuando el cuidador acepta. El dinero queda en el saldo de la plataforma **en Stripe**.
- Se transfiere al cuidador 48 h después de terminar, salvo disputa. La comisión se queda en la plataforma.
- **Libro mayor del dinero (022).** `payment` es el estado actual que leen la app y el panel; `ledger_entry` es la historia: cada
  movimiento (retenido, entregado, comisión, devuelto, corrección) con su causa, la referencia de Stripe y, si viene de una
  disputa, su decisión. Se escribe en la misma transacción que el cambio del pago, una vez por cobro y tipo, y PostgreSQL rechaza
  cambiarlo, borrarlo o vaciarlo. Los cobros que se devuelven sin tocar la reserva (pagó dos veces o tarde) también quedan. No
  lleva datos personales y no cuelga de la reserva ni de la cuenta; una reserva con pago no se puede borrar. La regla de qué
  asientos escribe cada camino está en `payments/domain/ledger.ts`; cada día a las cinco se comprueba que cada pago cuadra.
- Valoraciones: doble ciego, se publican cuando ambos valoran o a los 14 días. La persona valorada puede responder una vez,
  en público, durante 14 días desde que se ve (tabla `review_reply`, separada de la valoración). El equipo puede ocultar
  una respuesta sin tocar la nota.
- Denuncias de valoraciones y de respuestas: las puede hacer quien las lee, también sin cuenta (`text_report`, aparte de las
  denuncias de personas). Nada se oculta solo. Cada decisión lleva su motivo en `text_decision`, que no se edita ni se borra, y
  deshacer una medida le toca a otro administrador. El nombre y el correo de quien denunció sin cuenta se borran solos 6
  meses después de la decisión, o de la medida si la denuncia llegó a la vez.
- Levantar una suspensión con el botón del panel (028) pide un motivo y deja en `suspension_lift` quién, cuándo y por qué, en la
  misma transacción. No se edita ni se borra, y no cuelga de la cuenta. La persona suspendida no ve ni el motivo ni quién fue.
- Medidas sobre una valoración (017): **ocultar el comentario** (`comment_hidden_at`) deja las estrellas en la media;
  **retirarla** (`withdrawn_at`) la quita de la ficha, de la media y del orden de la búsqueda, y exige una causa. Toda
  consulta que enseñe o cuente valoraciones pasa por la misma condición de visibilidad.
- Denuncias de fichas de cuidador (018): el mismo flujo, con una copia de lo que se veía al denunciar (`profile_copy`). La foto de la
  copia es privada (`reported/` en el almacén) y solo la sirve el panel. La copia se borra con la cuenta o 6 meses después de la
  decisión.
- Medidas sobre una ficha (018, `profile_measure`): **retirar la foto** guarda su huella para no admitir el mismo archivo otra vez;
  **ocultarla** dura mientras el nombre o la presentación sigan diciendo lo mismo, sin que nadie tenga que reactivarla. Toda
  consulta que enseñe cuidadores pasa por `database/profile-visibility.ts`. **Suspender** es la suspensión de la 011.
- Galería del cuidador (019, `gallery`): hasta 8 fotos ordenadas, sin recortar, en dos tamaños y sin metadatos. La copia de una
  denuncia guarda también la galería. **Retirar fotos de la galería** borra solo esas, guarda su huella y la ficha sigue viéndose. Quien
  toque la cuenta y el perfil en la misma transacción bloquea `user` antes que `profile`.
- Ranking: media bayesiana + reservas completadas + tasa de respuesta, para que un único 5★ no gane a 80 de 4,9★.

### Riesgos a confirmar antes de la spec 008

- Stripe no es un servicio de escrow. Con pagos manuales, la cuenta conectada puede retener 90 días en España
  (fila "resto de países"). Para el saldo de la plataforma no encontramos plazo documentado. Regla propia
  provisional: el cuidado termina como máximo 90 días después del cobro. Confirmarlo con Stripe.
- Con este modelo la plataforma asume contracargos y saldos negativos (el titular suele tener 120 días).

## Legal (necesita asesor antes de lanzar)

RGPD; PSD2 (no custodiar fondos); DAC7 (declarar ingresos de cuidadores); DSA (reportes y moderación);
transparencia sobre cómo se verifican las reseñas; Ley 7/2023 de bienestar animal; seguro de responsabilidad.

## Tiendas

Los cuidados son servicios del mundo real, así que se cobran con Stripe y no con compras dentro de la app.
Apple exige borrado de cuenta en la app y, si hay login social, una opción respetuosa con la privacidad.

## Lo que aún no está (a fecha 2026-12-13)

- **Pruebas automáticas en móvil.** Solo hay Playwright en web. Maestro está elegido pero no hay ninguna prueba ni configuración.
- **Compilaciones iOS y Android en CI.** El CI construye solo las imágenes de la API y de la web. Compilar las apps y
  publicarlas en las tiendas entra con la spec 012 (T016), y para iOS exige cuenta de Apple Developer.
- **Avisos push y tareas diferidas.** Ni Expo Notifications ni pg-boss están en ningún `package.json`: hoy los avisos
  van por correo y los barridos de pagos corren con un temporizador de la API. Entran con la spec que los necesite.
- **Spec Kit** está fijado en la versión 1.5.0 (`.specify/init-options.json` e `integration.json`).
