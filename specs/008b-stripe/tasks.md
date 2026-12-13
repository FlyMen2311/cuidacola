# Tareas 008b

- [x] T001 Claves y configuración: variables validadas en `env.ts` (solo claves de prueba), `.env.example` y `compose.yaml`; sin clave sigue la pasarela simulada.
- [x] T002 Alta del cuidador: cuenta Express (API v2 de Stripe), enlace de alta, estado de cobros, transferencias semanales y bloqueo de aceptar sin cobros activos. El webhook `account.updated` pasa a T003, junto con el resto de la infraestructura de webhooks; mientras tanto el estado se consulta a Stripe al abrir la pantalla y al aceptar.
- [ ] T003 Cobro del dueño: sesión de Checkout, estados del pago, confirmación al volver y por webhook firmado, eventos guardados, caducidad, devolución si se cancela mientras paga.
- [ ] T004 Plazo para pagar: fecha de aceptación, estado «Pendiente de pago», caducidad, capacidad, correos, «completada» solo si pagada (006, 007, 009) y aviso en el chat.
- [ ] T005 Entrega 48 h después de terminar y devolución con Stripe, idempotentes; actualizar `due()`.
- [ ] T006 Pantallas: «Configurar cobros» y pago, con vuelta a la app en web y móvil y errores traducidos.
- [ ] T007 Borrado de cuenta con dinero retenido o cuenta de Stripe (FR-006).
- [ ] T008 Pruebas con Stripe falso, recorrido manual en el sandbox con la CLI de Stripe y `pnpm api:generate`.

## Avance (2026-12-13)

La rama `feat/stripe` (11 dic) se puso al día sobre `main` en `feat/stripe-sandbox`: T001 y T002 tal cual; T003 con el cobro y la
devolución reescritos para convivir con los reembolsos parciales y las disputas que `main` ya tiene (la versión antigua solo
devolvía el pago entero). El pago pasa por Stripe Checkout; el dinero queda «retenido» solo cuando llega el aviso firmado; los
reembolsos y las transferencias miran antes lo que Stripe ya hizo. Guía: `docs/pagos.md`.

Comprobado contra el sandbox real (2026-12-13): pago con la tarjeta 4242 → «retenido» por el aviso firmado (9,50 €: 1,43 € de
comisión, 8,07 € para la cuidadora); transferencia de 8,07 € a su cuenta conectada al vencer el plazo, sin repetirse al releer;
cancelación con la política del 50 % → devolución de 4,75 € en Stripe, sin repetirse al releer. Queda T004 a T008.
