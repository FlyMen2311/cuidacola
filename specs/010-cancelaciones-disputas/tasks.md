# Tareas de la spec 010

- [x] T001 Dominio de la política: función pura `refundFor` (`bookings/domain/cancellation.ts`) que, con el
      inicio, el total, el rol y el día de hoy en Madrid, devuelve lo que se devuelve, lo que se queda el
      cuidador (en bruto, la comisión la aplica la 008), el porcentaje y hasta qué día vale. Las reservas
      guardan fechas sin hora, así que los plazos son de días enteros: 7 o más → 100 %, de 2 a 6 → 50 %,
      menos de 2 o ya empezada → 0 %. El cuidador devuelve siempre el 100 %. Probado en los bordes y en los
      dos cambios de hora de Madrid; no se pierde ni un céntimo al redondear.
- [ ] T002 Cancelar con política: la API calcula y guarda el desglose, devuelve lo que toca y paga el
      resto; idempotente (FR-005). Pantalla de confirmación con el importe antes de aceptar.
- [ ] T003 Cuidador que cancela: devolución total, historial y tasa visible en la ficha (FR-003), aviso al
      dueño con el enlace para buscar otro cuidador.
- [ ] T004 Rol `admin` y sesión reciente; esqueleto del panel solo web (FR-012, FR-013).
- [ ] T005 Disputas: abrir (motivo, texto, fotos), congelar la entrega, respuesta de la otra parte en
      48 h (FR-006 a FR-008).
- [ ] T006 Resolver en el panel: vista de la reserva con chat, pagos y denuncias; decisión con importe y
      motivo; registro inmutable; correos a las partes (FR-009, FR-010).
- [ ] T007 Revisión por otra persona (FR-011) y comportamiento con cuenta borrada (FR-014).
- [ ] T008 Revisión final: recorridos de navegador en móvil y escritorio, accesibilidad, y la política
      escrita en la ficha y el resumen de reserva.
