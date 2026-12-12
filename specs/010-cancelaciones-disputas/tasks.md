# Tareas de la spec 010

- [ ] T001 Dominio de la política: función pura que, con inicio, momento de la cancelación y rol, devuelve
      el importe a devolver y a pagar al cuidador (FR-001 a FR-004), con pruebas de los bordes
      (justo 7 días, justo 2 días, cambio de hora de Madrid).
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
