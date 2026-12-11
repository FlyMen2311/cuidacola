# Spec 006: Reservas

Estado: aprobada por la autorización general del 2026-12-11.

## Qué y para qué

Quien busca pide cuidado a un cuidador para unas fechas y unas mascotas; el cuidador acepta o
rechaza. Todavía sin dinero: el pago retenido es la 008.

## Historias

### 1. Pedir una reserva (P1)

1. **Dada** una persona con perfil y mascotas, **cuando** elige servicio, fechas y mascotas en la
   ficha de un cuidador, **entonces** ve el total antes de enviar y la solicitud queda pendiente.
2. **Dadas** fechas, animales o servicio que el cuidador no admite, **entonces** ve por qué.

### 2. Responder (P1)

1. **Dada** una solicitud, **cuando** el cuidador la abre, **entonces** ve quién pide (nombre,
   inicial, municipio, foto), las mascotas con sus cuidados, las fechas, el total y el mensaje, y
   puede aceptar o rechazar.

### 3. Seguir y cancelar (P1)

1. **Dada** cualquier reserva, ambas partes ven su estado en «Mis reservas».
2. **Dada** una reserva pendiente o aceptada que no ha empezado, **cuando** una parte la cancela,
   **entonces** queda cancelada.

### 4. Avisos (P1)

Correo al cuidador con cada solicitud, y a la otra parte cuando se acepta, rechaza o cancela.

## Reglas

- FR-001 Alojamiento: de la entrada a la salida, se cobra por noche. Visita y paseo: uno por día.
- FR-002 El total es precio × noches o días × mascotas, calculado en el servidor y guardado.
- FR-003 Solo fechas desde hoy (hora peninsular), hasta un año vista y 60 noches o días.
- FR-004 Todos los días deben estar entre los que el cuidador puede.
- FR-005 Las mascotas son de quien pide y el cuidador admite su especie, tamaño y número.
- FR-006 En alojamiento, las reservas aceptadas no superan a la vez el máximo del cuidador.
- FR-007 Nadie se reserva a sí mismo; una sola solicitud pendiente por cuidador y fechas; máximo 10
  pendientes por persona.
- FR-008 Estados: pendiente, aceptada, rechazada, cancelada; y según la fecha, caducada (nadie
  contestó) o terminada.
- FR-009 El cuidador solo ve las mascotas incluidas en sus solicitudes. Nunca teléfono ni correo.
- FR-010 Las reservas salen al descargar los datos y se borran con la cuenta.

## Decisiones tomadas (cambiables)

- Precio por animal (los cuidadores lo ven al poner sus precios).
- Cancelación libre antes del día de inicio: aún no hay dinero. La política con plazos es la 010.
- Las mascotas se copian a la reserva tal como estaban al pedirla.
- Al borrar una cuenta, la otra parte deja de ver la reserva. Con pagos habrá que conservar lo que
  exija la ley (002 T023).

## Fuera de alcance

Mensajes entre las partes (007), pago (008), valoraciones (009), excepciones de calendario.
