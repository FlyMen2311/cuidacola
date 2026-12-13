# Constitución de Cuidacola

Cuidacola conecta a dueños de mascotas con cuidadores. Estos principios mandan
sobre cualquier spec, plan o línea de código. Lo que está en **DEBE** no se negocia sin enmienda.

## Principios

### I. La spec va primero
Ninguna funcionalidad se implementa sin `spec.md` aprobada por el propietario del producto, seguida de
`plan.md` y `tasks.md`. Una spec cada vez, una rama por spec. La spec describe qué y por qué; el plan, cómo.

Todo cambio que altere el comportamiento visible, los datos, el dinero o un contrato de la API pasa por
Spec Kit: o es una spec nueva, o es una enmienda aprobada de la spec a la que pertenece (con su `plan.md` y
`tasks.md` al día) antes de tocar el código. Solo se salta la spec lo que no cambia ese comportamiento:
erratas, comentarios, formato, actualización de dependencias sin efecto visible, regeneración del cliente de la API
y arreglos que devuelven al código lo que la spec ya dice. En la duda, se trata como cambio y pasa por la spec.

### II. El dinero es sagrado
- Cuidacola NUNCA custodia dinero en cuentas propias: lo retiene el proveedor de pagos regulado (Stripe Connect).
  Nuestro sistema registra y gobierna cuándo se libera.
- Importes DEBEN ser enteros en céntimos más divisa. Prohibidos los decimales en coma flotante.
- Todo movimiento queda en un libro mayor de solo inserción.
- Cobros, liberaciones y reembolsos DEBEN ser idempotentes; los webhooks se verifican y se deduplican.
- La reserva es una máquina de estados explícita: una transición no declarada es un error.

### III. Hexagonal donde hay reglas, simple donde no
- Backend: monolito modular, un módulo por contexto de negocio.
- Los módulos con reglas de negocio (reservas, pagos, valoraciones, disputas) DEBEN usar
  `domain/` + `application/` (puertos y casos de uso) + `adapters/`. El dominio no importa
  frameworks, ORM ni SDKs. La CI lo comprueba.
- Los CRUD sin reglas pueden ser controlador + repositorio. Pasan a hexagonal cuando aparece la primera regla.
- Un módulo solo usa a otro a través de su API pública.

### IV. Se prueba lo que puede hacer daño
- Dominio y casos de uso: test antes del código.
- Persistencia y proveedores: tests de integración contra servicios reales en contenedor o en modo test.
- Cada historia P1 DEBE tener al menos un test de extremo a extremo.
- `main` siempre en verde.

### V. Contratos compatibles
Las apps instaladas no se actualizan a la vez que el servidor. La API es versionada (`/v1`), descrita en
OpenAPI, y el cliente se genera de ese contrato. Un cambio incompatible exige versión nueva.

### VI. Bonito y sencillo
- Una acción principal por pantalla. Reservar un cuidado: 4 pasos como máximo.
- Solo se usan tokens de `packages/design-tokens`; nada de colores o espacios sueltos.
- Accesibilidad WCAG 2.2 AA: contraste, objetivos táctiles de 44 pt, lector de pantalla.
- Toda pantalla define sus estados: cargando, vacío, error y éxito.
- Textos en archivos de traducción desde la primera pantalla funcional (español primero).

### VII. Privacidad y confianza desde el diseño
- RGPD: mínimo de datos, borrado de cuenta desde la app, datos en la UE.
- La dirección exacta solo se muestra a la otra parte con la reserva pagada.
- Solo valora quien completó una reserva. Las valoraciones se publican a la vez (doble ciego).
- Autorización comprobada en el servidor en cada recurso. Secretos fuera del repositorio.

### VIII. Un código, tres plataformas
Web, iOS y Android salen de la misma app Expo. El código específico por plataforma se justifica en el plan.

### IX. No construir antes de necesitarlo
Sin microservicios, colas externas, caché ni dependencias nuevas hasta que una spec lo exija y el plan lo justifique.

### X. Reproducible
Versiones fijadas (`mise.toml`, lockfile, etiquetas de imagen). Todo el entorno arranca con `compose.yaml`.

### XI. La causa, no el síntoma
Todo fallo se reproduce, se identifica su causa y se corrige ahí, añadiendo la protección (test, regla o
comprobación) que impide que vuelva. Silenciar, reintentar o rodear un error no es corregirlo.

### XII. Mejor que lo que existe
Donde ya haya competidores, hay que superarlos en todos los aspectos. Cada spec DEBE revisar cómo resuelven
ellos ese punto (`docs/competencia.md`) y fijar un criterio medible que demuestre que lo hacemos mejor.

## Puertas de calidad (antes de integrar en `main`)
Formato y lint, tipos, reglas de arquitectura, tests y build de imágenes en verde. Revisión de seguridad
en las specs que tocan identidad, dinero o datos personales.

## Flujo de trabajo en git
`main` siempre desplegable y protegida: se integra solo por pull request, con CI en verde y squash.
Ramas cortas, PR pequeñas y Conventional Commits. Los secretos nunca entran en el historial.
Detalle en `docs/git.md`.

## Idioma
Documentación y specs en español. Código, nombres y commits en inglés.

## Gobierno
La constitución prevalece. Enmendarla requiere un commit propio, motivo y subida de versión
(mayor: se quita o cambia un principio; menor: se añade; parche: redacción).

**Versión**: 1.4.0 | **Ratificada**: 2026-12-11 | **Última enmienda**: 2026-12-13
