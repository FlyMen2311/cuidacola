# Tareas 027: Movimiento

Cada tarea es una PR. Primero su prueba, vista fallar; después el código.

- [x] T001 Las ocho animaciones funcionando en la página de la spec (https://claude.ai/artifact/GfZcgq4QTJ58B9qEZK4p6w).
      Aprobación del product owner.

## Historia 1: Lo que haces se nota (P1)

- [x] T002 [US1] `SavedNotice` y `useSaved()` (D1), y guardar perfil, oferta y mascota lo enseñan (D2). Prueba: tras guardar sale
      «Guardado» como `status` y a los tres segundos se ha ido; dos guardados seguidos dan un solo aviso.
- [x] T003 [US1] `Bounce` (D1); chat, estrellas y elegir (D2). Prueba: la estrella tocada y el dibujo elegido rebotan; con
      «reducir movimiento» no; un primer mensaje sugerido se va al escribir.

## Historia 2: Lo que cambia se ve cambiar (P2)

- [x] T004 [US2] Total al pedir una reserva y estado de una reserva (D3). Prueba: al elegir otro día el total entra moviéndose y
      acaba en la cifra correcta; con «reducir movimiento» cambia sin moverse.

## Historia 3: Las pantallas tranquilas respiran (P3)

- [x] T005 [US3] Fotos de la ficha del cuidador y estados vacíos (D4). Prueba: el dibujo de un estado vacío flota; con «reducir
      movimiento», quieto.

## Cierre

- [x] T006 Todas las pruebas de navegador, mirarlo en Android, `docs/diseno.md`, roadmap y `HANDOFF.md`.
      En el emulador se probaron «Guardado», elegir especie y un mensaje nuevo; estrellas, total, estado, fotos y estados vacíos
      solo en el navegador. Salieron dos fallos ajenos a la 027, arreglados: el teclado tapaba la caja del chat (#255) y el
      texto pasaba bajo la barra de estado (#256). El aviso «Guardado» vive en `components/saved-notice.tsx`, no en
      `motion.tsx` como decía el plan.
