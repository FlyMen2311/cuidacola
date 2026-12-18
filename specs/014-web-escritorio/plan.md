# Plan de la spec 014: Web de escritorio

Estado: **aprobado el 2026-12-19** por el product owner, con lo que propone al final.
Es un plan **retrospectivo**: la spec se aprobó el 2026-12-12 sin plan, y
este documento describe, leído del código el 2026-12-19, cómo se construyó y dónde cumple o no la constitución. No cambia nada.

## Decisiones

**D1. Un solo árbol de componentes con clases responsivas** (FR-001, FR-002): tres anchos, móvil (menos de 640 px), tableta
(640–1023) y escritorio (1024 o más), con los prefijos de Tailwind (Uniwind) y un ancho máximo de página en los tokens
(`max-w-page`). No hay pantallas duplicadas para escritorio.

**D2. Componer con CSS, no midiendo la ventana** (FR-003): la web pregenerada no sabe el ancho, así que lo que cambia con el ancho lo
deciden las clases. Así no hay saltos al cargar (CLS medido de 0,000 a 0,002 en T008).

**D3. Barra superior en escritorio, inferior en el resto**: `components/desktop-nav.tsx` (logotipo, Explorar, Reservas con insignia,
Cuenta) solo desde 1024 px; `tab-bar.tsx` por debajo. La app nativa no cambia (FR-005).

**D4. Paneles a la vez, cada uno con su URL**: búsqueda con lista y mapa fijo, ficha con columna lateral de reserva, Reservas como
bandeja y detalle. Lo que en móvil son pantallas sucesivas aquí convive, sin perder la ruta propia de cada cosa (SEO, enlaces). El
mapa se redimensiona con su contenedor y no se recrea (FR-008).

**D5. Ratón y teclado en los componentes compartidos** (FR-007): `hover` y `focus-visible` viven en botón, tarjeta, chip y campo, no en
cada pantalla; hay un enlace para saltar al contenido (`skip-link.tsx`).

## Cómo cumple la constitución

- **I. La spec va primero:** aprobada el 2026-12-12, sin plan hasta este.
- **IV. Probar lo que puede hacer daño:** no hay reglas de negocio nuevas. Todos los recorridos de navegador corren en dos proyectos
  de Playwright, móvil (Pixel 7) y escritorio (1440 × 900); la búsqueda se prueba además a 1280, 1920 y 2560 px y solo con teclado;
  axe (WCAG 2.1 A y AA) audita cada pantalla en los dos.
- **VI. Bonito y sencillo / VIII. Un código, tres plataformas:** D1 y D3.

## Huecos encontrados al escribir este plan

- **Huecos vacíos desde 1920 px.** El product owner preguntó el 2026-12-17 si la web aún dejaba fondo vacío; está anotado en
  `HANDOFF.md`: la cuenta y los formularios dejan mucho fondo a partir de 1920 px. La spec pide «aprovechar el ancho sin llenarlo», y
  solo la búsqueda se prueba a esos anchos. Es trabajo para una spec nueva o una ampliación de esta, con tu aprobación.
