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
- [x] T005 Disputas con texto: el dueño o el cuidador abre una disputa (motivo y texto de 10 a 2000
      caracteres) en los 2 días siguientes a terminar el cuidado y con el dinero retenido; eso congela la
      entrega, que se escribe en el mismo paso que comprueba que el dinero sigue retenido, para que entrega
      y disputa no se crucen. La otra parte da su versión una vez en 48 h (después ya no) y ambas se ven
      juntas; avisos por correo a las dos partes. La entrega del dinero pasa a ser **2 días después de
      terminar** (la 008 la hacía al día siguiente; `docs/arquitectura.md` ya decía 48 h), que es lo que
      deja tiempo para reclamar, y los textos de pago lo dicen. Probado: 4 unitarias del dominio, 7 de API
      (ventana, dinero retenido, una por reserva y en carrera, respuesta única y a tiempo, plazo vencido,
      validación) y a mano en Chrome con una reserva pagada y terminada (abrir, validación, estado, pago
      retenido, correo). **Sin recorrido de navegador automático:** las pruebas de navegador no tienen
      acceso a la base de datos y no pueden crear una reserva ya terminada; lo cubre la API.
- [x] T005b Fotos de prueba (FR-007): hasta 5 por parte, privadas y con enlace que caduca.
      Se guardan aparte de las públicas (prefijo `evidence/`, que la ruta pública no sirve), enteras
      (caben en 1600 px, sin recorte ni metadatos) y se entregan solo con direcciones firmadas para una
      foto que dejan de valer a los 10 minutos. Las ven el dueño, el cuidador y los administradores.
      Se pueden añadir y quitar mientras la disputa está abierta (la otra parte, solo mientras puede
      responder); decidida, quedan fijas. Pendiente, junto con 002 T023: qué pasa con los archivos si se
      borra una cuenta (hoy las filas se borran en cascada, pero el archivo queda en el almacén).
- [x] T006 Decidir en el panel (solo escritorio): cola de disputas abiertas (la más antigua primero),
      expediente con la reserva, el dinero, las dos versiones, las denuncias y el chat, y la decisión:
      entregar todo al cuidador, devolver todo al dueño o repartir (en un reparto, más de 0 y menos del
      total), siempre con un motivo de al menos 20 caracteres y una confirmación explícita. Cerrar la
      disputa, mover el dinero y escribir el registro es un solo paso; con dos decisiones a la vez gana una
      y la otra recibe 409. La comisión del 15 % solo se cobra sobre lo que se queda el cuidador. El
      registro `dispute_decision` no se puede modificar, borrar ni vaciar (lo impone un trigger, también si
      se borra la reserva), y las dos partes reciben un correo con la decisión y el motivo y la ven en su
      reserva. Quien participa en la reserva no puede decidirla. Probado: unitarias del reparto y de la
      regla, 7 de API (cola y expediente, los tres resultados con el dinero movido, correos y vista de las
      partes, decisión única en carrera, validación, conflicto de intereses, registro inmutable) y a mano
      en Chrome (cola, expediente, validación, confirmación, decisión, correos y registro en la base).
- [x] T007 Revisión por otra persona (FR-011) y comportamiento con cuenta borrada (FR-014).
      La primera decisión se aplica a los 7 días (cada 5 minutos se aplican las vencidas) salvo que
      la parte que no ganó pida revisión; la decide otro administrador, es definitiva y mueve el
      dinero al momento. Comprobado en navegador con dos administradores: pago `refunded`, 950
      devueltos, comisión 0. **Desvío de FR-014**: en vez de conservar los datos de una cuenta
      borrada hasta resolver, borrar la cuenta se rechaza (409 `MONEY_HELD`) mientras haya dinero
      retenido en una de sus reservas, porque el borrado arrastra reserva, pago y disputa. Si se
      prefiere el cierre diferido, es un cambio aparte.
- [x] T008 Revisión final: recorridos de navegador en móvil (390 px) y escritorio (1280 px) de ficha, reserva
      pagada, cancelación con devolución parcial y disputa con fotos, y comprobación de accesibilidad con axe
      (WCAG 2 A y AA: sin fallos en ficha, formulario de reserva, reserva y cancelación). La política (todo con
      7 días o más, la mitad de 2 a 6, nada con menos de 2; si cancela el cuidador, todo) está escrita en la
      ficha y junto al botón de enviar la solicitud.
- [ ] T009 Recorridos de navegador que faltaban (plan, «Huecos»), en móvil y escritorio: el dueño abre una disputa desde la
      reserva con una foto de prueba; un administrador la decide en el panel (escritorio); quien no ganó pide revisión y otro
      administrador la decide.
