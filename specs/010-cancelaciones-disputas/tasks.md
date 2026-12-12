# Tareas de la spec 010

- [x] T001 Dominio de la política: función pura `refundFor` (`bookings/domain/cancellation.ts`) que, con el
      inicio, el total, el rol y el día de hoy en Madrid, devuelve lo que se devuelve, lo que se queda el
      cuidador (en bruto, la comisión la aplica la 008), el porcentaje y hasta qué día vale. Las reservas
      guardan fechas sin hora, así que los plazos son de días enteros: 7 o más → 100 %, de 2 a 6 → 50 %,
      menos de 2 o ya empezada → 0 %. El cuidador devuelve siempre el 100 %. Probado en los bordes y en los
      dos cambios de hora de Madrid; no se pierde ni un céntimo al redondear.
- [x] T002 Cancelar con política: la cancelación guarda quién, el día en Madrid y lo que se devuelve
      (FR-004); `GET /me/bookings/:id/cancellation` dice lo que pasaría hoy con el dinero; si el importe que
      la persona vio ya no es el de hoy (empezó un día nuevo), la API responde 409 `REFUND_CHANGED` y la
      pantalla enseña la cifra nueva para confirmar otra vez. Los pagos se reparten (devuelto, comisión
      solo sobre lo que se queda el cuidador, resto al cuidador) con un estado nuevo `partly_refunded`; una
      cancelación anterior a la política devuelve todo. La confirmación de la app enseña el importe y hasta
      qué día vale antes de cancelar, y el bloque de pago se refresca al cancelar. Probado: 5 unitarias del
      reparto, 8 de API (todos los tramos, cuidador, importe cambiado, sin pago, cifra fijada) y el recorrido
      de navegador de pagar y cancelar.
- [x] T003 Cuidador que cancela: devuelve todo siempre (T002) y queda contado. La ficha pública muestra
      «Cancelaciones del último año: n de m reservas aceptadas» (m: aceptadas, incluidas las que luego
      canceló; las que cancela el dueño no cuentan contra el cuidador). Con 3 cancelaciones suyas en 90
      días pasa por detrás de los demás en los órdenes «mejor» y «valoración»; el de distancia no cambia y
      la ventana va corriendo día a día. El dueño recibe un correo con la devolución y un enlace a la
      búsqueda con el mismo servicio y tipo de mascota, y la reserva cancelada tiene el botón «Buscar otro
      cuidador». **Límite:** la búsqueda aún no filtra por fechas, así que el enlace no las lleva.
- [x] T004 Rol `admin` y esqueleto del panel: tabla `admin` (se da en base de datos, `docs/instalacion.md`),
      guarda de la API que responde 404 a quien no es admin y 403 `SIGN_IN_AGAIN` si la sesión tiene más
      de 5 minutos, y `/admin` solo en navegador de escritorio, con `noindex` y fuera del `robots.txt`.
      La pantalla pide la contraseña otra vez cuando hace falta y manda a casa a quien no es admin sin
      decir que existe (el aviso «solo en un ordenador» solo lo ve un admin). Probado: 5 pruebas de la API,
      el recorrido de navegador del que no es admin, y a mano en Chrome con una cuenta admin real:
      entrar, sesión antigua y volver a entrar. **Falta** (T006): el registro inmutable de decisiones y la
      lista de disputas; hoy el panel solo dice que no hay ninguna. No hay enlace al panel en la
      navegación: se entra por la dirección.
- [ ] T005 Disputas: abrir (motivo, texto, fotos), congelar la entrega, respuesta de la otra parte en
      48 h (FR-006 a FR-008).
- [ ] T006 Resolver en el panel: vista de la reserva con chat, pagos y denuncias; decisión con importe y
      motivo; registro inmutable; correos a las partes (FR-009, FR-010).
- [ ] T007 Revisión por otra persona (FR-011) y comportamiento con cuenta borrada (FR-014).
- [ ] T008 Revisión final: recorridos de navegador en móvil y escritorio, accesibilidad, y la política
      escrita en la ficha y el resumen de reserva.
