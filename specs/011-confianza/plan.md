# Plan de la spec 011: Confianza y seguridad

Estado: **aprobado el 2026-12-19** por el product owner, con lo que propone al final.
Es un plan **retrospectivo**: la spec se hizo sin plan el 2026-12-11 y
este documento describe, leído del código el 2026-12-19, cómo se construyó y dónde cumple o no la constitución. No cambia nada.

## Decisiones

**D1. Tres módulos, cada uno con su parte.**

- `reports`: denunciar a la otra parte de una reserva (historia 1) y, después, los textos públicos (016, 017, 018).
- `moderation`: el panel de denuncias, las sanciones (aviso o suspensión) y su revisión (T002, T002b, T002c).
- `blocks`: bloquear a alguien desde una reserva (T004).

Los dos primeros tienen reglas en `domain/`; `blocks` es casi solo guardar y leer, así que no tiene capa de dominio
(principio III).

**D2. Una denuncia por persona y reserva** (FR-003), con un índice único: dos a la vez no pasan. Solo puede denunciar quien participa
(FR-001); a quien no, la reserva le da `404`.

**D3. La persona denunciada no sabe nada** (FR-004): la denuncia no aparece en su descarga de datos ni en ninguna pantalla suya, y el
correo de una sanción da el motivo sin decir quién denunció.

**D4. Las decisiones del equipo no se editan**: el registro de sanciones y el de revisiones llevan triggers que rechazan cambiarlas o
borrarlas, como las decisiones de disputas (010).

**D5. Suspender corta el acceso al momento**: cierra las sesiones, impide entrar con contraseña o con Google, saca a la persona de la
búsqueda y de su ficha, y cancela sus reservas pendientes con devolución completa al dueño.

**D6. La revisión de una sanción va por un enlace firmado**: la persona suspendida no puede entrar, así que el correo trae un enlace
(`appeal-links.ts`, válido 7 días, para una sola suspensión) a una página pública. La decide otro administrador, como en la 010.

**D7. Bloquear no avisa**: quien está bloqueado ve al otro como un cuidador no disponible. Las reservas ya hechas siguen.

## Cómo cumple la constitución

- **I. La spec va primero:** ver «Huecos».
- **III. Hexagonal:** sí donde hay reglas (D1).
- **IV. Probar lo que puede hacer daño:** reglas en `moderation/domain/moderation.spec.ts`, `reports/domain/text-report.spec.ts` y
  `moderation/adapters/appeal-links.spec.ts`; integración en `test/report.e2e.spec.ts`, `test/moderation.e2e.spec.ts` y
  `test/block.e2e.spec.ts`. En el navegador: denunciar desde una reserva (`e2e/tests/reply-reports.spec.js`), suspender, revisar y
  levantar (`e2e/tests/profile-reports.spec.js`) y bloquear (`e2e/tests/blocks.spec.js`).
- **VII. Privacidad:** D3 y D7; las denuncias recibidas se conservan, pero no se enseñan (FR-005).

## Huecos encontrados al escribir este plan

- **El panel de moderación, las sanciones, su revisión y el bloqueo se construyeron sin que la spec los describa** (principio I). La
  spec solo tiene la historia de denunciar; su estado y su «Fuera de alcance» dicen que el panel, las sanciones y bloquear quedaban
  para «partes siguientes». Se hicieron como tareas T002, T002b y T004 (PR #54, #55 y #56), y solo FR-006, añadida el 2026-12-17,
  habla de suspensiones. Propongo escribir en la spec las historias y reglas de lo que ya existe (lo que describen D4 a D7) y que las
  apruebes, en una PR de documentos.
- **T003 (verificación de identidad) sigue abierta**: necesita un proveedor, probablemente de pago.
