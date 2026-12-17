# Constitución de Cuidacola

Cuidacola conecta a dueños de mascotas con cuidadores. Estos principios mandan
sobre cualquier spec, plan o línea de código. Lo que está en **DEBE** no se negocia sin enmienda.

## Principios

### I. La spec va primero
Ninguna funcionalidad se implementa sin `spec.md` aprobada por el propietario del producto, seguida de
`plan.md` y `tasks.md`. Una spec cada vez. La spec describe qué y por qué; el plan, cómo.

- La aprobación es de cada spec y de cada plan, y queda escrita en el «Estado» de la spec. Una autorización general no vale.
- La spec, el plan y las tareas DEBEN estar en `main` antes que su código, en otra pull request. La CI lo comprueba.
- Entre las tareas y la primera línea de código se pasa la revisión de coherencia (`/speckit-analyze`).
- Se usan los comandos de Spec Kit, no documentos escritos aparte que se les parezcan.

Todo cambio que altere el comportamiento visible, los datos, el dinero o un contrato de la API pasa por
Spec Kit: o es una spec nueva, o es una enmienda aprobada de la spec a la que pertenece (con su `plan.md` y
`tasks.md` al día) antes de tocar el código. Solo se salta la spec lo que no cambia ese comportamiento:
erratas, comentarios, formato, actualización de dependencias sin efecto visible, regeneración del cliente de la API
y arreglos que devuelven al código lo que la spec ya dice. En la duda, se trata como cambio y pasa por la spec.

### II. El dinero es sagrado
- Cuidacola NUNCA custodia dinero en cuentas propias: lo retiene el proveedor de pagos regulado (Stripe Connect,
  con cobros y transferencias separados).
  Nuestro sistema registra y gobierna cuándo se libera.
- Importes DEBEN ser enteros en céntimos más divisa. Prohibidos los decimales en coma flotante.
- Todo movimiento queda en un libro mayor de solo inserción: PostgreSQL rechaza cambiarlo o borrarlo.
- Cobros, liberaciones y reembolsos DEBEN ser idempotentes; los webhooks se verifican y se deduplican.
- La reserva es una máquina de estados explícita: una transición no declarada es un error.

### III. Hexagonal donde hay reglas, simple donde no
- Backend: monolito modular, un módulo por contexto de negocio.
- Los módulos con reglas de negocio DEBEN usar `domain/` + `application/` (puertos y casos de uso) + `adapters/`.
  El dominio solo importa dominio; `application/`, solo `domain/` y `application/`. NestJS, Fastify, Drizzle, Better Auth,
  Stripe, S3 y los módulos de Node se quedan en `adapters/`. La CI lo comprueba (dependency-cruiser).
- Los CRUD sin reglas pueden ser controlador + repositorio. Pasan a hexagonal cuando aparece la primera regla.
- Un módulo usa a otro por sus casos de uso, sus puertos y los tipos de su dominio. Un adaptador puede leer tablas de otro
  módulo en una consulta, pero lo que decide quién se ve (bloqueos, suspensiones, fichas ocultas) está en un solo sitio.
  Escribir en tablas de otro módulo solo se admite si tiene que ir en la misma transacción, y el plan lo dice.

### IV. Se prueba lo que puede hacer daño
- Dominio y casos de uso: test antes del código.
- Persistencia y proveedores: tests de integración contra servicios reales en contenedor (Testcontainers) o en modo test.
- Cada historia P1 DEBE tener al menos un test de extremo a extremo: en la API o, si tiene pantalla, en el navegador
  (Playwright, en móvil y escritorio).
- Una migración que toca datos existentes DEBE probar que lo anterior sigue igual. Las ya fusionadas no se editan.
- `main` siempre en verde.

### V. Contratos compatibles
Las apps instaladas no se actualizan a la vez que el servidor. La API es versionada (`/v1`), descrita en
OpenAPI, y el cliente se genera de ese contrato (`pnpm api:generate`); la CI falla si no coincide. Un cambio
incompatible exige versión nueva. Lo que entra por la API se valida con su esquema (Zod); una imagen, por su contenido.

### VI. Bonito y sencillo
- Una acción principal por pantalla. Reservar un cuidado: 4 pasos como máximo.
- Estilos con clases de Tailwind (Uniwind) y los tokens de `packages/design-tokens/theme.css`; nada de colores o espacios
  sueltos, salvo en las ilustraciones, los logotipos ajenos y el mapa, que no entiende clases y copia los tokens.
- Accesibilidad WCAG 2.2 AA: contraste, objetivos táctiles de 44 pt, lector de pantalla y, en la web, teclado.
- Toda pantalla define sus estados: cargando, vacío, error y éxito.
- Textos en archivos de traducción desde la primera pantalla funcional (español primero).

### VII. Privacidad y confianza desde el diseño
- RGPD: mínimo de datos, borrado de cuenta desde la app, datos en la UE.
- La dirección exacta solo se muestra a la otra parte con la reserva pagada.
- Solo valora quien completó una reserva. Las valoraciones se publican a la vez (doble ciego).
- Autorización comprobada en el servidor en cada recurso.
- Las fotos se guardan sin metadatos. Las pruebas y las copias de denuncias no son públicas nunca.
- Ni secretos ni datos personales en el repositorio, en los registros o en las direcciones.

### VIII. Un código, tres plataformas
Web, iOS y Android salen de la misma app Expo (Expo Router). Las páginas públicas se sirven ya pintadas desde el
servidor, para buscadores y conexiones lentas. El código específico por plataforma (`.web.tsx`) se justifica en el plan.

### IX. No construir antes de necesitarlo
Sin microservicios, colas externas, caché ni dependencias nuevas hasta que una spec lo exija y el plan lo justifique.

### X. Reproducible
Versiones fijadas (`mise.toml`, `pnpm-lock.yaml`, etiquetas de imagen, acciones de GitHub por su hash). Todo el entorno
arranca con `compose.yaml`. Los paquetes de Expo se añaden con `expo install`, que elige la versión compatible.

### XI. La causa, no el síntoma
Todo fallo se reproduce, se identifica su causa y se corrige ahí, añadiendo la protección (test, regla o
comprobación) que impide que vuelva. Silenciar, reintentar o rodear un error no es corregirlo.

### XII. Mejor que lo que existe
Donde ya haya competidores, hay que superarlos en todos los aspectos. Cada spec DEBE revisar cómo resuelven
ellos ese punto (`docs/competencia.md`) y fijar un criterio medible que demuestre que lo hacemos mejor.

## Stack
Es el que hay y con el que se cumplen estos principios. Las versiones y los motivos están en `docs/arquitectura.md`.

- **App:** Expo, React Native y Expo Router para web, iOS y Android; Tailwind con Uniwind; textos con i18next.
- **API:** NestJS sobre Fastify, en TypeScript; Better Auth para la identidad; Zod y OpenAPI para el contrato.
- **Datos:** PostgreSQL con PostGIS, mediante Drizzle. Archivos en un almacén compatible con S3.
- **Pagos:** Stripe Connect.
- **Herramientas:** monorepo con pnpm, mise, Docker Compose, Biome, Vitest, Playwright y GitHub Actions.

Cambiar una de estas piezas, o añadir otra, pide una spec y un plan que lo justifiquen (principio IX).

## Puertas de calidad (antes de integrar en `main`)
- **`pnpm check` en verde:** formato y lint, documentos de las specs, tipos, reglas de arquitectura, tests y build.
- **En la CI, además:** secretos, cliente de la API al día, imágenes construidas, recorridos de navegador con auditoría de
  accesibilidad, título de la pull request y spec aprobada antes del código.
- **Revisión de seguridad** en las specs que tocan identidad, dinero o datos personales, como una tarea de `tasks.md`.

## Flujo de trabajo en git
`main` siempre desplegable y protegida en GitHub: se integra solo por pull request, con CI en verde, squash y el sí del
propietario del producto. Lo que aún no se puede publicar no llega a las personas hasta que está completo.
Ramas cortas, PR pequeñas y Conventional Commits. Los secretos nunca entran en el historial.
Detalle en `docs/git.md`.

## Idioma
Documentación y specs en español. Código, nombres y commits en inglés.

## Gobierno
La constitución prevalece. Enmendarla requiere una pull request propia, motivo, aprobación del propietario del producto y
subida de versión (mayor: se quita o cambia un principio; menor: se añade; parche: redacción).

Cada plan dice cómo cumple los principios que le tocan. Si el código incumple uno, se corrige el código o se enmienda la
constitución; mientras tanto queda escrito en `HANDOFF.md`. No se deja pasar en silencio.

**Versión**: 2.0.0 | **Ratificada**: 2026-12-11 | **Última enmienda**: 2026-12-17
