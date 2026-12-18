# Tareas de la spec 020: Pantallas más simples

Una PR por tarea, en este orden. Cada una termina con `pnpm check` en verde, sus pruebas escritas antes, los recorridos que toca adaptados,
axe y capturas a 360, 390, 1280, 1920 y 2560 px, con datos y sin ellos. Las pantallas se comparan con la maqueta y con los problemas de la spec.

## Base

- [x] T001 Piezas comunes: `menu.tsx` (D5, D13) y `row.tsx` (D9) en `apps/app/src/components/ui/`, con teclado, foco y lector de pantalla, y los
      iconos de la barra de estado en `components/page.tsx`, `screen.tsx` y la portada (D12). (FR-001, 009, 010)

## Historias 1 y 2: buscar y elegir (P1)

- [x] T002 [H1] Portada con buscador en `app/index.tsx`, que pasa el código postal a `app/(tabs)/search.tsx` sin ponerlo en la dirección (D1),
      con el contenido centrado en monitores grandes y Explorar en una columna antes de buscar (D14). (FR-002, 008, 011, 013)
- [x] T003 [H2] API: `home` en la búsqueda, en `modules/sitters` (D2), con `pnpm api:generate`. (FR-005, 006)
- [x] T004 [H2] Tarjeta con la casa y precio con su unidad, en `features/search/result-card.tsx` (D2, D3). Se mide la búsqueda antes y después.
      (FR-005, 008)
- [x] T005 [H2] Ficha con la casa primero en `app/sitters/[id].tsx`, y «Denunciar» en el menú de la ficha, de cada valoración y de cada respuesta
      (D3, D4, D5). Se mide el tiempo con 4G. (FR-002, 003, 004, 007, 011)
      Medido a 390 px con la CPU frenada 4 veces y seis fotos de ruido, más pesadas que las reales (mediana de 7):

      | | 4G normal (9/5 Mbps) | 4G lento (1,6/0,75 Mbps) | Descarga |
      |---|---|---|---|
      | Primera foto, antes | 1,1 s | 6,5 s | 1.731 kB |
      | Primera foto, ahora | 0,8 s | 3,7 s | 1.060 kB |

      El precio va junto a «Pedir reserva», siempre a la vista, y no debajo del nombre, para no repetirlo.
## Historia 3: mis reservas (P1)

- [x] T006 [H3] API: `disputeToAnswer` en `modules/bookings` (D6), con `pnpm api:generate`. (FR-012)
- [x] T007 [H3] Los tres grupos en `features/bookings/groups.ts`, la lista, la columna de escritorio y el número de la pestaña (D6). Sin
      reservas, una sola columna (D14). (FR-002, 008, 013)
- [x] T008 [H3] Detalle de la reserva: estado, una acción, una caja y «Ayuda con esta reserva», con `next-step.ts` (D7, D8). Se prueba cada estado
      con cada papel. (FR-002, 003, 007, 012)

## Historias 4 y 5: cuenta y cuidador (P2)

- [x] T009 [H4] Cuenta con filas en `app/(tabs)/account.tsx`, y la foto en `app/profile.tsx` (D9). (FR-002, 003)
- [x] T010 [H5] Oferta con un interruptor por servicio en `app/sitter.tsx` (D10). (FR-002, 012)
- [x] T011 [H5] Fotos de la casa en cuadrícula en `app/gallery.tsx` (D11). (FR-003, 009)

## Cierre

- [x] T011b Revisión de seguridad y privacidad, que pide la constitución: `home` solo lleva fotos públicas y nunca retiradas, de cuidadores
      ocultos, suspendidos o bloqueados; `disputeToAnswer` solo lo ve quien debe contestar; el código postal no sale en direcciones ni
      registros; y antes de pagar se sigue viendo todo lo de hoy. (FR-004, 005, 007, 012)
- [x] T011c Animaciones en los cambios: `components/motion.tsx`, las hojas, las líneas que se abren, los interruptores, la cuadrícula y el
      número de la pestaña, con «reducir movimiento» respetado (D15). (FR-014)
- [x] T012 Revisión completa en web y en Android: letra grande, sin JavaScript, textos largos, los altos y los tiempos de «Cómo se mide», y
      que ninguna función se ha perdido, una por una. Lo que falle se corrige con su prueba. (FR-001 a 014)
- [x] T013 Documentación: `docs/diseno.md`, `docs/competencia.md`, roadmap y notas en la 013, 014, 015 y 019.
- [ ] T014 (product owner) Prueba con cinco personas que no conozcan la app: encontrar cuidador y enviar una solicitud en menos de 3 minutos.

## Dependencias

La T001 va antes que todas. T003 antes que T004, y T006 antes que T007. La T009 va después de la T007: quita de Cuenta el aviso de
solicitudes pendientes, que pasa al número de la pestaña (D9). Por lo demás, las historias 1, 2, 3, 4 y 5 no dependen entre sí: si hubiera que
parar, con la T005 ya se puede publicar la mejora que más se nota.
