# Spec 025: Acabado

Estado: historias, orden y fotos de licencia libre **aprobados el 2026-12-19** por el product owner («si sigue» a las dos preguntas
del final). La spec, su plan y la maqueta (https://claude.ai/artifact/KR4rc6kc2firawdNMPkKfS) **aprobados el 2026-12-19**
(«si empieza, si aun se puede hacer mejor hazlo»).
Depende de la 013 (rediseño), la 015 (pulido visual), la 020 (pantallas más simples) y la 023 (pantallas grandes), todas en uso.
Responde al product owner del 2026-12-19: «mejora todas las pantallas en diseño para que no se vean baratas, tanto en web como
en móvil».

## Qué y para qué

La revisión del 2026-12-19 (https://claude.ai/artifact/KhCSmYmn8C5Q21HYoJmQLy) miró las 13 pantallas principales a 390 px y
a 1440 px, con una reserva terminada, valoraciones y respuesta. La estructura funciona; lo que abarata son acabados que se
repiten en muchas pantallas:

- Las fotos de los datos de prueba son círculos de un color: cualquier pantalla parece vacía.
- En el ordenador, los botones principales ocupan toda la tarjeta (hasta 700 px).
- La reserva enseña datos sin etiqueta («Paseos», «17 dic») y el estado del dinero en gris pequeño.
- En la ficha del cuidador la foto va centrada en la banda y el nombre a la izquierda, debajo.
- Un chat sin mensajes es un hueco en blanco con dos frases grises.
- En las tarjetas de búsqueda el precio pesa más que el nombre.
- En la portada, «Cómo funciona» usa las mismas marcas que las garantías (los círculos numerados se descartaron en la 015).
- En el ordenador, el título de una página casi no se distingue del de una tarjeta.
- En la tarjeta de la cuenta, un correo largo se parte por la mitad de una palabra (visto al cerrar la 024).
- Al pedir una reserva, la columna de la derecha no resume nada: ni con quién, ni qué días, ni cuánto.

La cuenta queda fuera: la arregla la 024.

## Historias

### 1. La app se ve con fotos de verdad (P1)

Como product owner, quiero revisar la app y sacar las capturas de las tiendas con fotos reales, para ver lo que verá la gente.

**Aceptación:**

1. **Dado** el entorno de desarrollo, **cuando** se cargan los datos de demostración, **entonces** las personas, las casas y las
   mascotas tienen fotos reales de licencia libre, con su licencia anotada.
2. **Dado** producción, **entonces** esos datos no existen.

### 2. Una reserva se entiende de un vistazo (P1)

**Aceptación:**

1. **Dado** una reserva, **entonces** cada dato va en una fila con icono y etiqueta: servicio, fechas, mascota y total.
2. El estado del dinero es una etiqueta de color («Pago retenido», «Entregado al cuidador», «Devuelto»), no texto gris.
3. **Al pedir una reserva en el ordenador**, la columna de la derecha resume lo elegido (cuidador con su foto, servicio, fechas,
   mascota y total) y se rellena mientras eliges; el botón va abajo y está activo cuando ya no falta nada.

### 3. La ficha del cuidador se ordena alrededor de su foto (P1)

**Aceptación:**

1. La foto va a la izquierda, montada sobre la banda verde, y a su lado el nombre, la nota con estrellas y la ciudad.
2. La hoja de debajo no deja picos verdes en las esquinas de la banda.

### 4. Cada pantalla tiene un orden claro (P2)

**Aceptación:**

1. **En el ordenador**, un botón principal mide lo que su texto (mínimo 200 px) y va a la derecha, con la acción secundaria al
   lado. **En el móvil** sigue a todo lo ancho.
2. **En el ordenador**, el título de una página mide 32 px; el de una tarjeta, entre 18 y 20.
3. **Búsqueda**: el nombre pesa más que el precio; «Nuevo» va como texto junto a la ciudad; la nota con estrellas cuando la hay.
4. **Portada**: las garantías llevan cada una su icono (escudo, estrella, flecha de vuelta), para que no se confundan con los
   pasos de «Cómo funciona». Los pasos no se numeran con círculos: en la 015 ya se probaron y no gustaron.
5. **Cuenta**: un correo largo cabe en una línea y, si no, se corta con puntos suspensivos; nunca se parte una palabra.

### 5. Un chat vacío invita a escribir (P3)

**Aceptación:**

1. Sin mensajes, el chat enseña un dibujo y dos o tres primeros mensajes que se pueden tocar para empezar.
2. El aviso de hablar y pagar dentro de la app va en una tarjeta con su escudo.

## Reglas

- R1. Se cuida igual el móvil (390 px) que el ordenador (1440 px): cada pantalla tocada tiene maqueta en los dos.
- R2. Solo con los tokens de `packages/design-tokens/theme.css`; si falta uno, se añade allí.
- R3. Ningún texto nuevo sin pasar por `es.json`.
- R4. Las fotos de demostración solo se cargan en desarrollo y en las pruebas, nunca en producción.

## Cómo se mide

- **SC-1**: capturas de antes y después de cada pantalla tocada, a 390 y 1440 px, en la página de la maqueta.
- **SC-2**: en el ordenador, ningún botón principal mide más de 360 px de ancho (prueba de navegador).
- **SC-3**: sin fallos de axe en las pantallas tocadas, en móvil y ordenador.
- **SC-4**: la prueba con cinco personas (020 T014) se hace con esta versión.

## Casos límite

- Un cuidador sin foto: su inicial sobre fondo de color, no un círculo liso.
- Una reserva de varias mascotas: una fila por mascota.
- Pedir una reserva sin fechas elegidas: el resumen dice qué falta («Elige los días»).

## Fuera de alcance

- La cuenta (la 024), salvo el correo de su tarjeta (historia 4).
- El modo oscuro.
- El mapa propio (la 012).

## Comparación (principio XII)

Rover y Airbnb resumen la reserva al lado mientras eliges y ordenan la ficha alrededor de la foto de la persona. Se revisarán
sus pantallas al hacer la maqueta.

## Respuestas del product owner (2026-12-19)

1. Las historias y su orden (1 a 5): sí.
2. Fotos de un banco de imágenes de licencia libre para los datos de demostración: sí.
