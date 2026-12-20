# Plan 025: Acabado

Estado: **aprobado el 2026-12-19** por el product owner, con la maqueta (T001): https://claude.ai/artifact/KR4rc6kc2firawdNMPkKfS

## Contexto técnico

- App Expo (web con renderizado en servidor y Android), estilos con Uniwind y los tokens de `packages/design-tokens/theme.css`.
- Ninguna pantalla nueva, ningún endpoint nuevo, ninguna migración. Lo único nuevo fuera de `apps/app` es el script de los datos
  de demostración, que habla con la API como lo hacen las pruebas de navegador.
- Comparación (principio XII): Rover y Airbnb, al hacer la maqueta (T001).

## Decisiones

### D1. Datos de demostración con fotos reales (historia 1)

- `pnpm demo` (`e2e/demo/seed.mjs`) crea, en el entorno local, seis cuidadores de Valencia con foto, fotos de su casa, oferta
  y precios distintos; una dueña con dos mascotas con foto; una reserva terminada con valoración y respuesta, y una en curso con
  mensajes. Usa la API por HTTP (alta, confirmación por Mailpit, subida de fotos), así las fotos pasan por el mismo proceso que
  las de verdad: se reducen y se les quita la ubicación. Vive en `e2e/` porque ese paquete ya tiene lo necesario para leer la
  base local; si la API frena las altas seguidas, el script espera un minuto y sigue.
- Las fotos van en `e2e/demo/photos/` (JPEG de unos 1200 px, menos de 300 kB cada una), de Unsplash o Pexels, con su autor,
  su página y su licencia en `e2e/demo/photos/CREDITS.md`. Ninguna cara de menores; ninguna marca reconocible.
- R4: el script se niega a correr si la API no está en `localhost`, y no hay migración ni código de la API que lo cargue: en
  producción no existe.
- Las pruebas de navegador siguen con su imagen mínima (`PICTURE`); las capturas de la maqueta y de «Resultado» salen de
  `pnpm demo`.

### D2. La reserva con filas (historia 2)

- `features/bookings/detail-row.tsx`: icono, etiqueta pequeña y valor; servicio, fechas, una fila por mascota y total.
- `features/bookings/money-tag.tsx`: el estado del dinero como etiqueta (`sun-soft` retenido, `forest-soft` entregado,
  `coral-soft` devuelto), con el texto que ya hay en `es.json`.
- Al pedir una reserva (`app/book.tsx`) en el ordenador, `aside` lleva un resumen que sale de los valores del formulario: el
  cuidador con su foto, el servicio, los días, las mascotas y el total; sin días dice «Elige los días». El botón va al pie del
  resumen y está activo cuando no falta nada. En el móvil el resumen va encima del botón, como hoy el total.

### D3. La ficha del cuidador (historia 3)

- En `app/sitters/[id].tsx` la foto (96 px en el móvil, 128 en el ordenador) va a la izquierda, montada sobre el borde de la
  banda, y a su lado el nombre, la nota con estrellas y la ciudad. La hoja de debajo empieza recta bajo la banda, sin picos.
- Sin foto: su inicial sobre `forest-soft` (`Avatar` ya lo hace).

### D4. Orden (historia 4)

- **Botones en el ordenador**: `Actions` (`components/ui/actions.tsx`) pone la acción principal a la derecha, del ancho de su
  texto (mínimo 200 px) y la secundaria a su lado; en el móvil, una debajo de otra, a todo lo ancho. Se usa en los formularios y
  pantallas de esta spec; el botón suelto no cambia, para no tocar la cuenta.
- **Títulos**: token `--text-display` (32 px) en `theme.css`; el título de página lo usa desde `lg`. El de tarjeta sigue en
  `title` (20 px).
- **Búsqueda**: el nombre en `font-heading text-lg`, el precio en `text-base`; «Nuevo» como texto junto a la ciudad; estrellas
  cuando hay nota.
- **Portada**: las garantías con su icono (`ShieldCheck`, `Star`, `Undo2`); los pasos de «Cómo funciona» siguen sin números.
- **Correo en la cuenta**: una línea con puntos suspensivos (`numberOfLines={1}`), y entero para el lector de pantalla.

### D5. Chat vacío (historia 5)

- Sin mensajes: un dibujo, y tres primeros mensajes como botones («¿Qué días te vienen bien?», «Te cuento cómo es mi mascota»,
  «¿Podemos conocernos antes?»). Tocar uno lo pone en el cuadro de escribir, no lo envía.
- El aviso de hablar y pagar dentro de la app, en una tarjeta con `ShieldCheck`.

## Cómo cumple la constitución

- I: spec, plan y maqueta aprobados antes del código; una PR por tarea.
- IV: cada tarea empieza por su prueba de navegador, vista fallar.
- XII: la comparación con Rover y Airbnb va en la maqueta.
- Accesibilidad: axe en cada pantalla tocada, en móvil y ordenador (SC-3); el resumen al pedir una reserva no se oculta a los
  lectores de pantalla, porque no repite el formulario: es lo que se va a pagar.
- Datos personales: las fotos de demostración son de personas que aceptaron la licencia del banco; ninguna se usa fuera de
  desarrollo.

## Riesgos

- Que una foto del banco tenga condiciones que no permitan el uso: se anota la licencia de cada una y solo se usan las de Unsplash
  License o Pexels License, que permiten el uso gratuito sin atribución obligatoria.
- `Actions` cambia dónde está un botón: las pruebas que lo buscan por nombre no cambian; las que miden posición, sí.
