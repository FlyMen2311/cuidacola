# Arquitectura

## Stack

| Capa                   | Elección                                                             | Por qué                                                                       | Descartado                                                |
| ---------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------- |
| Apps web, iOS, Android | Expo SDK 58 (React Native 0.88) + Expo Router                        | Un solo código; el web se renderiza en servidor (Node, `server.mjs`) para SEO | Flutter (web floja en SEO); Next.js + app aparte (dos UI) |
| Estilos                | Tokens propios + `StyleSheet`                                        | Cero dependencias nativas, coherencia total                                   | Librerías de estilos: se reevalúa si molesta              |
| API                    | NestJS 12 sobre Fastify, Node 24 LTS, TypeScript 6                   | Módulos e inyección de dependencias encajan con hexagonal                     | Hono (habría que montar la estructura a mano)             |
| Contrato               | REST + OpenAPI, cliente generado                                     | Apps antiguas siguen funcionando                                              | tRPC (acopla versiones de app y servidor)                 |
| Datos                  | PostgreSQL 18 + PostGIS, Drizzle                                     | Búsqueda por cercanía; SQL tipado con geometría                               | Prisma (PostGIS limitado)                                 |
| Identidad              | Better Auth (email, Google, Apple)                                   | Datos en nuestra base, integración con Expo                                   | Clerk (coste y datos fuera)                               |
| Pagos                  | Stripe Connect: cobros y transferencias separados                    | Retener y liberar al terminar el cuidado                                      | Custodiar dinero (exige licencia de pagos)                |
| Tareas diferidas       | pg-boss                                                              | Liberaciones y caducidades sin Redis                                          | BullMQ                                                    |
| Fotos                  | S3 compatible (Garage en local)                                      | MinIO está archivado                                                          | MinIO                                                     |
| Avisos / correo        | Expo Notifications / Mailpit en local                                |                                                                               |                                                           |
| Calidad                | Biome, Vitest, dependency-cruiser, Playwright (web), Maestro (móvil) |                                                                               |                                                           |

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

Contextos previstos: identity, pets, caregivers, search, bookings, payments, reviews, messaging, trust.

## Reserva y dinero

```
solicitada → aceptada → pagada (retenida) → en curso → terminada → [48 h] → liberada → valoraciones
     └ rechazada / caducada       └ cancelada (reembolso según política)   └ en disputa → resuelta
```

- Se cobra cuando el cuidador acepta. El dinero queda en el saldo de la plataforma **en Stripe**.
- Se transfiere al cuidador 48 h después de terminar, salvo disputa. La comisión se queda en la plataforma.
- Valoraciones: doble ciego, se publican cuando ambos valoran o a los 14 días.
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
