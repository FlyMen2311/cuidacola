# Plan de la spec 015: Pulido visual (web y app)

Estado: **aprobado el 2026-12-19** por el product owner, con lo que propone al final.
Es un plan **retrospectivo**: la spec se aprobó el 2026-12-12 sin plan, y
este documento describe, leído del código el 2026-12-19, cómo se construyó y dónde cumple o no la constitución. No cambia nada.

## Decisiones

**D1. Pulir sobre el sistema de la 013 y la composición de la 014, sin piezas nuevas de comportamiento.** Ni rutas, ni textos, ni
reglas cambian; cada tarea toca tokens, componentes compartidos o la composición de una pantalla.

**D2. La fuente de marca se sirve desde el propio servidor web y se prueba** (T001): el servidor sirve los ficheros que cuelgan de
`.pnpm`, y `e2e/tests/fonts.spec.js` comprueba en el navegador que la fuente se dibuja.

**D3. La escala vive en los tokens** (T006): texto de lectura de 14 px o más, un anillo de foco único visible también sobre el verde,
una variante de botón `critical` para lo que no tiene vuelta atrás y un solo campo de texto (`Field`) para todos los cuadros sueltos.

**D4. Cada tarea se revisa renderizada** a 390 y 1440 px y en el emulador, con capturas de antes y después (criterio de la spec).

## Cómo cumple la constitución

- **I. La spec va primero:** aprobada el 2026-12-12, sin plan hasta este.
- **IV. Probar lo que puede hacer daño:** no hay reglas nuevas; las pruebas de antes siguen pasando y `fonts.spec.js` cierra el
  defecto que lo estropeaba todo (la fuente que no cargaba). Accesibilidad con axe en los recorridos de navegador.
- **VI. Bonito y sencillo:** es el objetivo de la spec.

## Huecos encontrados al escribir este plan

- **Seis tareas siguen marcadas a medias** (`[~]`); dos ya están hechas y las demás tienen lo pendiente escrito:
  - T002: está hecho (acceso, registro, recuperar y despedida usan las dos mitades, `split`); solo falta marcarla.
  - T003: tarjetas de la búsqueda más ricas y la aparición suave de la foto.
  - T004: las reseñas a la vista en la ficha.
  - T005: está hecho lo que pedía; solo falta marcarla.
  - T006: documentar las escalas de radios (hoy conviven `card`, `control`, `2xl` y `3xl`) y de sombras, y revisar renderizado.
  - T008: cuenta, mascotas, chat y panel; parte se hizo «sin revisar aún renderizado».
- **El fondo vacío desde 1920 px** que preguntaste el 2026-12-17 (ver el plan de la 014) cae en T008: la cuenta y los formularios.
- **La decisión del modo oscuro sigue abierta** (recomendación de la spec: sí, después de cerrar el claro).

Si se aprueba, propongo terminar T002 a T008 como siguiente trabajo visual, empezando por la cuenta y los formularios a 1920 px.
