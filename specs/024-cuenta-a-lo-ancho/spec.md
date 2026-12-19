# Spec 024: La cuenta a lo ancho

Estado: **aprobada el 2026-12-19** por el product owner, con la maqueta (https://claude.ai/artifact/U1AuSPeCFENRACr27XHZAA) y un
cambio: la tarjeta «Añadir mascota» (ver el final).
Depende de la 023 (la cuenta con su menú en el ordenador), en uso.
Responde a la pregunta del product owner del 2026-12-19, al ver «Mis mascotas» en el ordenador: «¿no te parecen estas
pantallas incompletas?».

## Qué y para qué

Medido el 2026-12-19 a 1440 × 900, con la web de `main`:

- **Las partes de la cuenta acaban a 288 px del final de la barra.** La barra llega a 1328 px; mascotas, perfil, añadir
  mascota, mis datos y personas bloqueadas acaban en 1040. La 023 dejó todo con el ancho de un formulario (576 px), también lo
  que no es un formulario.
- **«Mis mascotas» es una lista de tarjetas delgadas** con el nombre y «Perro · Mediano», y debajo una barra verde de 576 px que
  pesa más que las mascotas. No enseña lo que el dueño viene a revisar: la edad y lo que el cuidador tiene que saber.
- **Los formularios dejan medio panel vacío** a la derecha y no enseñan cómo quedará lo que se escribe.

En el móvil la cuenta está bien; solo cambia lo que dice la tarjeta de una mascota (historia 1).

## Historias

### 1. Mis mascotas, de un vistazo (P1)

Como dueño, quiero ver a mis mascotas con lo que el cuidador sabrá de ellas, para revisar que está todo.

**Aceptación:**

1. **Dado** un ordenador (1024 px o más), **cuando** abro «Mis mascotas», **entonces** las mascotas salen en una cuadrícula que
   llega hasta el final de la barra, con 2 tarjetas por fila a 1024 px y 3 a 1440 o más.
2. **Dada** una mascota, **entonces** su tarjeta enseña la foto (o el dibujo de su especie), el nombre, especie, tamaño y edad, y
   la primera línea de sus cuidados si los tiene; también en el móvil.
3. **Entonces** «Añadir mascota» es la última tarjeta de la cuadrícula, con borde discontinuo y un «+», no una barra. Tiene el
   ancho de una columna y el alto de su fila, y el «+» y el texto van en una sola línea.
4. **Dado** un móvil, **entonces** la lista y el botón siguen como hoy, salvo la línea de cuidados de la tarjeta.

### 2. Un formulario enseña cómo quedará (P1)

Como persona que rellena su perfil o el de una mascota en un ordenador, quiero ver al lado cómo lo verán los demás.

**Aceptación:**

1. **Dado** un ordenador de 1280 px o más, **cuando** edito mi perfil, **entonces** la tarjeta «Así te ven los demás» (con
   «Añadir foto») está a la derecha del formulario, fija al desplazarse, y el formulario conserva sus 576 px.
2. **Cuando** añado o edito una mascota, **entonces** a la derecha está su tarjeta tal como la verá el cuidador, y cambia
   mientras escribo.
3. **Dado** un ordenador de menos de 1280 px, **entonces** no cabe al lado: la tarjeta va encima del formulario, como en el móvil.

### 3. Nada acaba a medias (P2)

**Aceptación:**

1. **Mis datos**: «Descargar» y «Borrar» son dos tarjetas lado a lado que llegan hasta el final de la barra.
2. **Personas bloqueadas**: la lista es una cuadrícula como la de las mascotas; cada tarjeta lleva la inicial, el nombre, desde
   cuándo y «Desbloquear» como botón secundario. Vacía, el aviso ocupa todo el ancho, con un escudo en vez del perro.
3. **Ninguna parte de la cuenta** acaba más de 32 px antes del final de la barra en un ordenador de 1280 px o más.

### 4. La oferta y las fotos del cuidador (P2)

Como cuidador en un ordenador, quiero ver cómo me verán mientras escribo mi oferta, y dónde irán las fotos de mi casa.

**Aceptación:**

1. **Tu oferta**: el formulario va por partes («Sobre ti», «Servicios y precios», «Cuándo puedes»), cada una en su tarjeta, y a
   la derecha está mi tarjeta de la búsqueda y la cabecera de mi ficha, que cambian mientras escribo. La tarjeta «Las fotos de
   tu casa» sale de la oferta en el ordenador (ya está en el menú); queda un enlace en la vista previa.
2. **Las fotos de tu casa**: se ven los ocho huecos desde el principio, el primero grande; las normas van al lado. Con fotos,
   cada hueco enseña la suya.
3. Los botones de guardar y de elegir fotos tienen el ancho de su texto.

### 5. Las pantallas sueltas de la cuenta (P3)

**Aceptación:**

1. **Pedir una revisión** empieza donde el logo, con el motivo y el formulario a la izquierda y, a la derecha, qué pasa después
   en tres pasos.
2. **Cuenta borrada** no tiene flecha de volver (ya no hay cuenta a la que volver); lleva una marca de hecho, «Volver al inicio»
   y «Crear otra cuenta».

## Reglas

- R1. Solo en el ordenador (1024 px o más), salvo la línea de cuidados de la tarjeta (historia 1.2).
- R2. Un formulario sigue en 576 px (R3 de la 023); lo que cambia es que tiene algo útil al lado.
- R3. Sin desplazamiento horizontal en ningún ancho.
- R4. La vista previa es solo para mirar: no se pulsa ni la lee dos veces un lector de pantalla.

## Cómo se mide

- **SC-1**: a 1280, 1440, 1920 y 2560 px, mascotas, perfil, añadir mascota, mis datos, bloqueadas, la oferta, las fotos de la
  casa y pedir una revisión acaban donde acaba la barra
  (lo comprueba `e2e/tests/wide-screens.spec.js`).
- **SC-2**: con dos mascotas, a 1440 px las dos están en la misma fila.
- **SC-3**: la vista previa de una mascota cambia al escribir su nombre.
- **SC-4**: sin fallos de axe en las pantallas tocadas, en móvil y ordenador.

## Casos límite

- Muchas mascotas: la cuadrícula crece hacia abajo; no hay límite de filas.
- Cuidados largos: la tarjeta enseña una línea con «…»; el texto entero está al editarla.
- Sin foto: el dibujo de la especie; «Otro» enseña la inicial, como hoy.

## Fuera de alcance

- Poner fotos de mascotas desde la lista (ya se hace al editarla).
- El móvil, salvo la línea de cuidados.

## Comparación (principio XII)

Rover enseña las mascotas del dueño como tarjetas con foto y datos básicos, y añadir una es un enlace aparte. No encontré cómo lo
hace Gudog sin cuenta.

## Decisiones del product owner (2026-12-19)

1. **La maqueta:** aprobada, salvo la tarjeta «Añadir mascota». En la maqueta salía estrecha y con el texto partido en dos
   líneas («esto está raro»): la línea de cuidados no se cortaba y ensanchaba las otras columnas. Las columnas tienen el mismo
   ancho, y la tarjeta lleva el «+» y el texto en una línea (historia 1.3).
2. **La línea de cuidados en el móvil:** sí. Respondió «sí» sin separar las dos preguntas; lo tomo como sí a las dos (era la
   recomendada).
3. Pidió hacerlo «lo mejor posible, con varias vueltas».
4. **Ampliación (mismo día):** a la pregunta «¿has revisado todas las pantallas?» respondió «sí, revisa todas las pantallas y
   mejóralas». Entran la oferta y las fotos del cuidador, las tarjetas de bloqueadas, pedir una revisión y la cuenta borrada
   (historias 3.2, 4 y 5), con su maqueta (secciones 5 a 9).
5. **El plan y las secciones 5 a 9 de la maqueta:** «si sigue», en respuesta a la pregunta de si aprobaba el plan.
