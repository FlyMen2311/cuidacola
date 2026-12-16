# Tareas de la spec 019: Galería de fotos del cuidador

Orden de dependencia. Cada tarea termina con `pnpm check` en verde y sus pruebas.

- [ ] T001 Dominio: máximo, orden, descripción y las medidas que se combinan con `gallery_removed`, con pruebas antes. (FR-003, 007, 012)
- [ ] T002 Migración y tablas (D1, D8, D10), con una prueba de que las denuncias, copias y decisiones anteriores siguen igual.
- [ ] T003 Fotos en dos tamaños, sin recortar y sin metadatos (D2). (FR-004, 006)
- [ ] T004 API del cuidador: ver, subir, ordenar, describir y quitar; y la galería en la ficha pública. (historia 1, FR-001, 002, 005, 008,
      009, 010)
- [ ] T005 Pantalla del cuidador: subir varias, ver cómo va cada una, ordenar, describir y quitar, con los avisos de privacidad.
      (historia 1)
- [ ] T006 La galería en la ficha y el visor, en móvil y escritorio (D7). (historia 2)
- [ ] T007 Denuncias: la copia con la galería, la versión, retirar una o varias, las huellas, deshacer y los correos. (historia 3,
      FR-011, 012, 013)
- [ ] T008 Panel: galería de antes y de ahora y elegir cuáles se retiran; aviso al cuidador (D12). (historia 3)
- [ ] T009 Datos personales: descarga, borrado con la cuenta y borrado a los 6 meses, también de las copias. (FR-011, 014)
- [ ] T010 Revisión en navegador (360 px y escritorio), recorridos e2e, accesibilidad, tiempo de carga y `pnpm check`.
- [ ] T011 Documentación: roadmap, `docs/competencia.md`, `docs/arquitectura.md`, `docs/produccion.md` y notas en la 004, la 005, la 015 y la 018.

La T004 no se publica sin la T008: nadie debe poder enseñar fotos que el equipo no puede retirar.
