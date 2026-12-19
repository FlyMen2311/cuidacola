# Spec 011: Confianza y seguridad

Estado: primera parte (denuncias) aprobada por la autorización general del 2026-12-11. El panel de moderación, las sanciones, su
revisión y el bloqueo se construyeron después (T002, T002b, T002c y T004) sin que esta spec los describiera; las historias 2 a 4 y
las reglas FR-007 a FR-012 los recogen tal como están, y el product owner las aprobó el 2026-12-19 al aprobar el plan. La
verificación de identidad sigue pendiente (T003).

## Qué y para qué

Quien ha tratado con otra persona a través de una reserva puede denunciar un problema, para que el
equipo lo revise.

## Historias

### 1. Denunciar (P1)

1. **Dada** una reserva en la que participo, **cuando** denuncio a la otra persona eligiendo un motivo
   y, si quiero, contando qué ha pasado, **entonces** queda registrada y se me confirma.
2. **Dado** que ya he denunciado esa reserva, **entonces** no puedo denunciarla otra vez.

### 2. Moderar (P1)

1. **Dada** una denuncia, **cuando** una persona del equipo la abre en el panel, **entonces** ve qué cuenta, la reserva y su chat,
   y decide con un motivo escrito: sin medidas, aviso o suspensión.
2. **Dada** una persona denunciada por tres personas distintas, **entonces** sale primero en la cola, sin sanción automática.

### 3. Recurrir una suspensión (P1)

1. **Dada** una suspensión, **cuando** la persona abre el enlace de su correo, **entonces** ve el motivo y puede contar su versión,
   una sola vez, sin poder entrar en la cuenta.
2. **Dada** esa versión, **cuando** otra persona del equipo decide, **entonces** levanta o mantiene la suspensión, con motivo, y es
   definitivo.

### 4. Bloquear (P1)

1. **Dada** una reserva, **cuando** bloqueo a la otra persona, **entonces** ninguno de los dos puede pedir reservas al otro y la
   otra persona no recibe aviso.
2. **Dada** mi lista de bloqueos en Cuenta, **cuando** desbloqueo a alguien, **entonces** todo vuelve a ser como antes.

## Reglas

- FR-001 Solo puede denunciar quien participa en la reserva (así no se puede acosar a desconocidos).
  Se denuncia a la otra parte de la reserva.
  Excepción (016, ampliación A, FR-010): la respuesta pública a una valoración la puede denunciar cualquiera que la lea,
  porque se denuncia un texto publicado y no a una persona.
  Lo mismo con una valoración (017) y con la ficha pública de un cuidador (018). Cómo se portó alguien se sigue denunciando solo
  desde la reserva. La 018 puede acabar en la misma suspensión, con la misma revisión.
- FR-002 Motivos: `no_show` (no se presentó), `unsafe` (puso en riesgo al animal o a personas),
  `harassment` (trato abusivo), `fraud` (intento de estafa o de pagar fuera), `other`.
- FR-003 Detalle opcional de hasta 1000 caracteres. Una denuncia por persona y reserva.
- FR-004 La otra persona nunca sabe quién la ha denunciado ni ve la denuncia.
- FR-005 Las denuncias que hago salen en mis datos; se borran con mi cuenta. Las que recibo no se
  muestran, pero se conservan mientras no se borre la cuenta de quien las recibe.
- FR-006 (añadida y aprobada por el product owner el 2026-12-17) Si el equipo levanta una suspensión mientras hay una revisión
  pendiente, la revisión se cierra: sale de «Revisiones», ya no se puede decidir y la persona recibe un correo que dice que
  su cuenta vuelve a estar activa.

- FR-007 Solo personas con rol `admin`, con sesión reciente, moderan. Nunca hay sanción automática.
- FR-008 Suspensión de 7, 30 o 90 días o hasta que se levante. Suspender cierra las sesiones al instante, impide entrar (con
  contraseña o con Google), saca a la persona de la búsqueda y de su ficha, y cancela sus reservas pendientes con devolución
  completa al dueño; a la otra parte de cada reserva se le avisa.
- FR-009 A quien se sanciona se le envía el motivo por correo, sin decir quién denunció (FR-004).
- FR-010 Las decisiones de moderación y de revisión no se editan ni se borran (la base de datos lo impide).
- FR-011 La revisión llega por un enlace firmado, válido 7 días y para una sola suspensión, y la decide otra persona del equipo
  distinta de la que suspendió.
- FR-012 Bloquear no avisa: para quien está bloqueado, el otro es un cuidador no disponible. Las reservas ya hechas siguen, y la
  búsqueda y las fichas públicas no cambian (son públicas, sin sesión).

## Fuera de alcance (partes siguientes)

Verificación de identidad (T003). Ocultar a alguien bloqueado en la búsqueda y en las fichas públicas.
