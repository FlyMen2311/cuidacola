# Tareas de la spec 016

Pruebas primero en cada tarea. Al cambiar un endpoint o su esquema: `pnpm api:generate`. Verificar con `pnpm check`.

## Sustituto al cancelar

- [x] T001 Dominio: quién puede cubrir unas fechas (servicio activo, días de la semana, hueco con `hasRoom`, mascotas) y
      diferencia de precio. Pruebas unitarias. (FR-002, FR-003)
- [x] T002 Caso de uso `Substitutes` y `GET /v1/me/bookings/{id}/substitutes` (solo el dueño, solo reservas canceladas por el
      cuidador). Excluye al que canceló, sancionados y bloqueos en los dos sentidos. E2E con base de datos real. (FR-001, FR-003)
- [x] T003 Pantalla: lista de sustitutos en la reserva cancelada, con precio y diferencia, y estado «nadie libre» con las
      opciones de ampliar zona o ajustar fechas. 360 px y escritorio. (historia 1)
- [x] T004 La pantalla de reservar acepta servicio, fechas, cuidador y mascotas por la dirección y los rellena; el envío sigue
      siendo del dueño. (FR-004)
- [x] T005 El correo de cancelación enlaza a la reserva (con los sustitutos) y conserva el enlace de búsqueda como segunda
      opción. (decisión 6)
## Respuesta a valoraciones

- [x] T006 Dominio: quién puede responder y la ventana (visible hasta 14 días después). Pruebas unitarias. (FR-006)
- [x] T007 Migración de `review_reply`, puerto y adaptador del repositorio, caso de uso y
      `POST /v1/me/bookings/{id}/reviews/{direction}/reply`. E2E: responder, repetir (409), antes de ser visible, fuera de plazo.
- [x] T008 Las valoraciones públicas de la ficha incluyen la respuesta (campo opcional) y la respuesta se ve bajo cada valoración
      en la ficha y en la reserva. (historia 2.4)
- [x] T009 Pantalla: caja de respuesta (una vez, con contador de caracteres y botón que se desactiva al enviar). (historia 2.1, 2.2)
- [x] T010 Aviso a quien escribió la valoración cuando le responden. (FR-009)
## Moderación y datos

- [x] T011 Denunciar una respuesta con el flujo de la 011 y acción de «ocultar respuesta» en el panel; una respuesta oculta no
      sale en ninguna parte. (historia 2.3, decisión 8)
- [x] T012 Borrado de cuenta y exportación de datos incluyen las respuestas, con su prueba. (FR-007)
## Cierre

- [x] T013 Revisión renderizada (móvil 360 px y escritorio), accesibilidad (etiquetas, foco, objetivos táctiles) y `pnpm check`.
- [x] T014 Documentación: roadmap (016 pasa a «Hecha»), `docs/competencia.md` (las dos quejas pasan a «resueltas») y
      `docs/arquitectura.md` si cambia algo.

## Ampliación A: denunciar y ocultar respuestas

**Borrador: no empezar hasta que la ampliación esté aprobada.** La T011 se dio por hecha sin cumplir la historia 2.3: no se podía
denunciar desde la ficha y ocultar no pedía motivo. Estas tareas lo completan.

- [ ] T015 Dominio: motivos, quién puede denunciar, motivo mínimo de la decisión y conflicto de interés. Pruebas
      unitarias. (FR-010, FR-011, FR-014, FR-016)
- [ ] T016 Migración de `reply_report` y `reply_decision` (con disparador), repositorio y `POST /v1/review-replies/{id}/reports`. E2E: con
      cuenta, sin cuenta, repetida, propia, oculta, en doble ciego, de una reserva ajena y límite de envíos. (historia 3)
- [ ] T017 Cola, ficha y decisión en la API; se retira la ruta que oculta sin motivo. E2E: ocultar, mantener, volver a mostrar, dos
      a la vez, conflicto de interés, y que la nota no cambia. (historia 4, FR-018)
- [ ] T018 Correos: recepción y decisión a quien denuncia; motivo y cómo recurrir al autor. Prueba de que el autor no sabe
      quién denunció y de que no se le avisa si se mantiene. (FR-015)
- [ ] T019 Pantalla: «Denunciar» en cada respuesta, en la ficha y en la reserva, con y sin cuenta. (historia 3)
- [ ] T020 Panel: pestaña de respuestas denunciadas, con la ficha, la decisión y el aviso de más de 48 horas. (historia 4)
- [ ] T021 Datos personales: exportación, borrado de cuenta y borrado a los 6 meses de nombre y correo. Con prueba. (FR-017)
- [ ] T022 Revisión en navegador (360 px y escritorio), recorrido e2e de las historias 3 y 4, accesibilidad y `pnpm check`.
- [ ] T023 Documentación: roadmap, `docs/competencia.md`, `docs/arquitectura.md` y nota en la 011 FR-001.
