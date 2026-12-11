# Tareas 008b

- [ ] T001 Claves y configuración: variables validadas en `env.ts` y `.env.example`, pasarela simulada si faltan, cliente de Stripe falso para pruebas.
- [ ] T002 Alta del cuidador: cuenta Express, enlace de alta, estado de cobros, webhook `account.updated`, bloqueo de aceptar sin cobros activos.
- [ ] T003 Cobro del dueño: sesión de Checkout, estados del pago, confirmación al volver y por webhook firmado, eventos guardados, caducidad, devolución si se cancela mientras paga.
- [ ] T004 Entrega 48 h después de terminar y devolución con Stripe, idempotentes; actualizar `due()`.
- [ ] T005 Pantallas: «Configurar cobros» y pago, con vuelta a la app en web y móvil y errores traducidos.
- [ ] T006 Borrado de cuenta con dinero retenido o cuenta de Stripe (FR-006).
- [ ] T007 Pruebas con Stripe falso, recorrido manual en el sandbox con la CLI de Stripe y `pnpm api:generate`.
