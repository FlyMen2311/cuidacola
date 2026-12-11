# Tareas 008b

- [x] T001 Claves y configuración: variables validadas en `env.ts` (solo claves de prueba), `.env.example` y `compose.yaml`; sin clave sigue la pasarela simulada.
- [x] T002 Alta del cuidador: cuenta Express (API v2 de Stripe), enlace de alta, estado de cobros, transferencias semanales y bloqueo de aceptar sin cobros activos. El webhook `account.updated` pasa a T003, junto con el resto de la infraestructura de webhooks; mientras tanto el estado se consulta a Stripe al abrir la pantalla y al aceptar.
- [ ] T003 Cobro del dueño: sesión de Checkout, estados del pago, confirmación al volver y por webhook firmado, eventos guardados, caducidad, devolución si se cancela mientras paga.
- [ ] T004 Plazo para pagar: fecha de aceptación, estado «Pendiente de pago», caducidad, capacidad, correos, «completada» solo si pagada (006, 007, 009) y aviso en el chat.
- [ ] T005 Entrega 48 h después de terminar y devolución con Stripe, idempotentes; actualizar `due()`.
- [ ] T006 Pantallas: «Configurar cobros» y pago, con vuelta a la app en web y móvil y errores traducidos.
- [ ] T007 Borrado de cuenta con dinero retenido o cuenta de Stripe (FR-006).
- [ ] T008 Pruebas con Stripe falso, recorrido manual en el sandbox con la CLI de Stripe y `pnpm api:generate`.
