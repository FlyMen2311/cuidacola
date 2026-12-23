# Plan de la spec 013: Rediseño visual

Estado: **aprobado el 2026-12-19** por el product owner, con lo que propone al final.
Es un plan **retrospectivo**: la spec se hizo sin plan el 2026-12-11 y
este documento describe, leído del código el 2026-12-19, cómo se construyó y dónde cumple o no la constitución. No cambia nada.

## Decisiones

**D1. Todo valor visual nace en los tokens** (FR-001): colores, sombras de dos capas, escala tipográfica y radios están en
`packages/design-tokens/theme.css` y se usan como clases de Tailwind (Uniwind). Las pantallas no escriben colores ni medidas sueltas.

**D2. Pocas piezas comunes y repetidas.**

- `components/screen.tsx`: el marco de cada pantalla (título contenido, volver, error).
- `components/states.tsx`: carga con esqueletos, vacío y error, en todas las pantallas (T003).
- `components/ui/`: botones por jerarquía (una acción sólida por pantalla, el resto contorno o texto), avatar con foto y valoración.
- `components/motion.tsx` y `celebration.tsx`: entradas, transición lateral común y la celebración al enviar una solicitud.
- `components/tab-bar.tsx` y, en escritorio, `desktop-nav.tsx`.

**D3. Tres pestañas: Explorar, Reservas y Cuenta** (T004). El chat no tiene pestaña porque cada conversación cuelga de una reserva;
los no leídos se ven en la insignia de Reservas.

**D4. Movimiento que se puede apagar** (FR-002): Reanimated para las animaciones y `expo-haptics` para la vibración, todo detrás de
«reducir movimiento». La foto compartida entre la tarjeta y la ficha se descartó (T007): con Reanimated 4.7.1 es experimental y no
existe en web.

**D5. La web pregenerada dibuja lo mismo que el cliente** (FR-004): los colores que dependen del tema pasan por `useThemeColor`,
`useHydrated` y `withUniwind`, como dice `docs/diseno.md`.

## Cómo cumple la constitución

- **I. La spec va primero:** ver «Huecos».
- **IV. Probar lo que puede hacer daño:** no hay reglas nuevas (FR-005: ninguna pantalla cambia de comportamiento) y las pruebas de
  antes siguen pasando. La accesibilidad la mide axe (WCAG 2 A y AA) dentro de los recorridos de navegador (`audit` en
  `e2e/tests/helpers.js`).
- **VI. Bonito y sencillo:** es el objetivo de la spec; estados de carga, vacío y error en todas las pantallas (D2).
- **VIII. Un código, tres plataformas:** las mismas piezas en Android, iOS y web; la navegación de escritorio llegó después (014).

## Huecos encontrados al escribir este plan

- **Las muestras de T002 no constan como aprobadas, y el resto se rehízo igual.** La spec dice: «No se rehace nada más hasta que
  apruebes esas muestras». T002 sigue marcada como «pendiente de aprobar por el producto», pero T003 a T007 están hechas. Si se
  aprobaron de palabra, hay que escribirlo en la spec con su fecha; si no, toca que las mires ahora, sobre la app de hoy.
- **La spec promete una barra con Chat y Perfil**, y la app tiene Reservas y Cuenta (D3). Está explicado en T004, pero la spec no se
  cambió.
- **T008 sigue a medias**: probar con TalkBack y un lector en voz real, y medir el rendimiento en un móvil real. Necesita un teléfono
  de verdad (igual que T005d de la 005).

Si se aprueba, propongo corregir el estado y la barra en la spec, en una PR de documentos.
