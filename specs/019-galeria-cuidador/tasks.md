# Tareas de la spec 019: Galería de fotos del cuidador

Orden de dependencia. Cada tarea termina con `pnpm check` en verde y sus pruebas.

- [x] T001 Dominio: máximo, orden, descripción y las medidas que se combinan con `gallery_removed`, con pruebas antes. (FR-003, 007, 012)
- [x] T002 Migración y tablas (D1, D8, D10), con una prueba de que las denuncias, copias y decisiones anteriores siguen igual.
- [x] T003 Fotos en dos tamaños, sin recortar y sin metadatos (D2). (FR-004, 006)
- [x] T004 API del cuidador: ver, subir, ordenar, describir y quitar; y la galería en la ficha pública (D3, D4, D6, D11). (historia 1, FR-001, 002, 005, 008,
      009, 010, 015)
- [x] T005 Pantalla del cuidador: subir varias, ver cómo va cada una, ordenar, describir y quitar, con los avisos de privacidad
      (D3, D4, D5). Si elige más de las que caben, entran las primeras y se dice cuáles no. (historia 1, FR-004, 007)
- [x] T006 La galería en la ficha y el visor, en móvil y escritorio (D7). (historia 2, FR-006, 007, 008)
- [x] T007 Denuncias: la copia con la galería, la versión, retirar una o varias, las huellas, deshacer y los correos (D8, D9, D10). (historia 3,
      FR-011, 012, 013)
- [x] T008 Panel: galería de antes y de ahora y elegir cuáles se retiran; aviso al cuidador (D12). (historia 3)
- [x] T009 Datos personales: descarga, borrado con la cuenta y borrado a los 6 meses, también de las copias. (FR-011, 014)
- [x] T009b Revisión de seguridad y privacidad de todo lo anterior, con lo que dice el plan en «Pruebas». Lo que falle se corrige con su
      prueba.
- [x] T010 Revisión en navegador (360 px y escritorio), recorridos e2e, accesibilidad, `pnpm check` y los dos tiempos de la spec: subir
      cuatro fotos en menos de un minuto y ver la ficha en menos de 2,5 segundos.
      Medido con la CPU frenada 4 veces y fotos de 12 megapíxeles (unos 3,3 MB cada una):

      | | 4G normal (9/5 Mbps) | 4G lento (1,6/0,75 Mbps) |
      |---|---|---|
      | Subir cuatro fotos | 28 s | 157 s |
      | Primera foto de la ficha, antes | 5,3 s | 9,4 s |
      | Primera foto de la ficha, ahora | 0,8 s | 1,1 s |

      La primera foto esperaba a que arrancara la app; ahora va en la página que manda el servidor (`components/ui/picture.web.tsx`).
      Desde el navegador, las fotos de 48 megapíxeles (de 8 a 15 MB) pasan del límite de 5 MB y se rechazan con su motivo.
- [x] T010b Reducir las fotos en el navegador antes de enviarlas (D13), con su recorrido, y medir otra vez la subida. (FR-003, FR-012)
      Medido igual que en la T010: cuatro fotos de 12 megapíxeles suben en 6 s con 4G normal (antes 28) y en 16 s con 4G lento (antes
      157); cuatro de 48 megapíxeles, que antes se rechazaban, en 10 y 19 s.
- [x] T011 Documentación: roadmap, `docs/competencia.md`, `docs/arquitectura.md`, `docs/produccion.md` y notas en la 004, la 005, la 015 y la 018. Además, las
      consultas de «Cómo se mide» (cuidadores con 3 fotos o más, y solicitudes con galería y sin ella), solo con totales.
- [x] T012 Reducir las fotos también en la app instalada (D15), probado en el emulador de Android. (FR-003)

La T004 no se publica sin la T007, la T008, la T009 y la T009b: nadie debe poder enseñar fotos que el equipo no puede retirar, ni que se
queden guardadas al borrar la cuenta.
