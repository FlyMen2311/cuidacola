# Tareas de la spec 018: Denunciar un perfil

Orden de dependencia. Cada tarea termina con `pnpm check` en verde y sus pruebas.

- [x] T001 Dominio: motivos, medidas que se combinan, quién puede decidir y cuándo está corregido, con pruebas antes. (FR-002,
      006, 009, 010)
- [x] T002 Mover a `reports` las piezas comunes de las denuncias (D8), sin cambiar nada: las pruebas de la 016 y la 017 pasan tal cual.
- [x] T003 Migración y tablas (D1 a D4), con una prueba de que las denuncias y decisiones anteriores siguen igual.
- [x] T004 Separar «visible» de «apagada» (D5) y aplicar la ficha oculta en todas las vías públicas. (FR-007, 008, 009)
- [x] T005 Denunciar una ficha: ruta con y sin cuenta, copia con su foto, límites y respuestas. (historia 1, FR-001, 003, 005, 013)
- [x] T006 Cola, ficha con el antes y el ahora, y decisión: mantener, retirar la foto, ocultar y deshacer. (historia 2, FR-004, 006)
- [x] T007 Suspender desde una ficha con todo lo de la 011 (D7).
- [ ] T008 Correos: a quien denuncia y al cuidador. (FR-011, 012)
- [ ] T009 Pantalla: «Denunciar esta ficha», y el aviso al cuidador con lo que tiene que cambiar. (historias 1 y 3)
- [ ] T010 Panel: la pestaña «Fichas». (D9)
- [ ] T011 Datos personales: descarga, borrado con la cuenta y borrado a los 6 meses, también de las copias y sus fotos. (FR-014)
- [ ] T012 Revisión en navegador (360 px y escritorio), recorridos e2e, accesibilidad y `pnpm check`.
- [ ] T013 Documentación: roadmap, `docs/competencia.md`, `docs/arquitectura.md` y notas en la 004, la 005 y la 011.
