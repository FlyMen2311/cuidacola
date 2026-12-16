# Tareas de la spec 017: Denunciar valoraciones

Orden de dependencia. Cada tarea termina con `pnpm check` en verde y sus pruebas. Ninguna empieza sin aprobar el plan.

- [ ] T001 Dominio: motivos, causas, medidas y qué puede decidir cada administrador, con pruebas antes. (FR-002, 006, 011)
- [ ] T002 Migración y tablas comunes (D1, D2), sin cambiar nada de lo que hace la 016: sus pruebas pasan tal cual, más una que
      comprueba que las denuncias y decisiones anteriores siguen ahí y que las decisiones no se pueden editar.
- [ ] T003 Visibilidad: retirada y comentario oculto en ficha, media, búsqueda, reserva y descarga, con pruebas de que el texto no
      se escapa y de que el doble ciego no cambia. (FR-005, 006, 009, 010, 014)
- [ ] T004 Denunciar una valoración: ruta con y sin cuenta, límite y respuestas. (historia 1, FR-001, 012)
- [ ] T005 Cola, ficha con datos de la reserva y efecto en la nota, y decisión. (historia 2)
- [ ] T006 Correos: a quien denuncia, a quien escribió y, si cambia su nota, a la persona valorada. (historia 3, FR-012, 013)
- [ ] T007 Pantalla: «Denunciar» en cada valoración, aviso de comentario oculto y la opción que no se puede enviar (D8).
- [ ] T008 Explicación de cómo funcionan las valoraciones. (historia 4, FR-015)
- [ ] T009 Panel: la pestaña «Valoraciones» con las dos colas y las tres medidas. (D7)
- [ ] T010 Datos personales: descarga, borrado con la cuenta y borrado a los 6 meses, con pruebas. (FR-014)
- [ ] T011 Revisión en navegador (360 px y escritorio), recorrido e2e, accesibilidad y `pnpm check`.
- [ ] T012 Documentación: roadmap, `docs/competencia.md`, `docs/arquitectura.md`, nota en la 009 y la consulta para vigilar qué
      estrellas tienen las retiradas.
