# Plan de la spec 007: Chat y avisos

Estado: **aprobado el 2026-12-19** por el product owner, con lo que propone al final.
Es un plan **retrospectivo**: la spec se hizo sin plan el 2026-12-11 y
este documento describe, leído del código el 2026-12-19, cómo se construyó y dónde cumple o no la constitución. No cambia nada.

## Decisiones

**D1. El chat vive dentro del módulo `bookings`.** Un mensaje solo existe dentro de una reserva y quién puede escribir depende de su
estado, así que comparte módulo: `domain/chat.ts` (cuándo está abierto y los límites), `application/chat.ts` (leer, escribir, marcar
como leído) y `adapters/` (`drizzle-chat-repository.ts`, `chat.controller.ts`). La tabla `chat_message` cuelga de la reserva.

**D2. Quién puede escribir lo decide el estado que se enseña** (FR-003): `chatOpen` reutiliza `shownStatus` de la 006. Abierto si la
reserva está pendiente, esperando pago o aceptada, y hasta 14 días después de terminar. Leer se puede siempre.

**D3. Solo las dos partes** (FR-001): leer y escribir pasan por `bookings.find`, que filtra por quien participa; ajena da `404`.

**D4. Un mensaje se escribe en una transacción que bloquea la reserva.** Así el orden de los mensajes es el orden en que se guardan,
y dentro se cuentan dos cosas: los mensajes de esa persona en esa reserva en el último minuto (máximo 20, FR-002) y si ya había alguno
sin leer. Solo el primero sin leer manda correo (historia 2).

**D5. Leído = hasta dónde ha llegado cada parte.** La reserva guarda `owner_read_at` y `sitter_read_at`; marcar como leído solo avanza,
nunca retrocede (`greatest`). Los contadores de «Mis reservas» salen de comparar con esa fecha.

**D6. La app pregunta cada 4 segundos** con el chat abierto (`features/bookings/chat.ts`), pidiendo solo lo que llegó después del
último mensaje. Es la decisión de la spec; una conexión permanente sería otra spec.

**D7. El correo no lleva el mensaje** (FR-004): dice «Tienes un mensaje nuevo» y enlaza al chat.

## Lo que cambió después

- **Borrar una cuenta** (FR-005): si la reserva se conserva por un pago (002 T023), sus mensajes se borran igual. Lo prueba
  `test/dispute.e2e.spec.ts`.
- **El equipo lee el chat de una reserva con disputa o denuncia** (010, 011): la ficha del panel lo enseña para decidir. Es la
  excepción a FR-001.

## Cómo cumple la constitución

- **I. La spec va primero:** aprobada por la autorización general del 2026-12-11, que la constitución actual ya no admite, y sin plan
  hasta este.
- **III. Hexagonal:** sí (D1).
- **IV. Probar lo que puede hacer daño:** reglas en `domain/chat.spec.ts`; integración en `test/booking.e2e.spec.ts` (mensajes en
  orden, sin leer y un solo correo; cerrado a otros y tras cancelar; frena a quien escribe sin parar; datos y borrado); recorrido de
  navegador.
- **VII. Privacidad:** ni teléfono ni correo entre las partes (es el objetivo de la spec), y el aviso no lleva el texto.

## Huecos encontrados al escribir este plan

- **El límite de 20 mensajes por minuto es por reserva, no por persona.** FR-002 dice «20 por minuto y persona»; el código cuenta los
  de esa persona en esa reserva. Alguien con cinco reservas podría escribir 100 por minuto, repartidos. El límite general de la API
  sigue frenando a quien abuse. Propongo cambiar la regla de la spec para que diga lo que hace el código, porque protege lo que
  importa: que nadie inunde a otra persona.
- **T003 (notificaciones push) sigue bloqueada**: necesita cuentas de Expo, Firebase y Apple.
