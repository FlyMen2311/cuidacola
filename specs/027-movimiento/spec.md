# Spec 027: Movimiento

Estado: **aprobada el 2026-12-22** por el product owner («Sí, apruebo la 027»), con las ocho animaciones funcionando en su página
(https://claude.ai/artifact/GfZcgq4QTJ58B9qEZK4p6w).
Depende de la 013 (rediseño: `components/motion.tsx`), la 025 (acabado) y la 026 (formularios por partes), en uso.
Responde al product owner del 2026-12-21: «añádeme animaciones donde se pueda para que sea más guapo» y «sigue mejorando
donde se pueda el diseño».

## Qué y para qué

La app ya se mueve al entrar en una pantalla (las listas suben una tras otra), al pulsar (los botones se hunden un poco) y al
desplegar. Pero los momentos en que pasa algo por lo que hace la persona son quietos: un mensaje enviado aparece de golpe, las
estrellas se encienden sin más, guardar el perfil no da ninguna señal y el total de una reserva salta de una cifra a otra.
Son justo los momentos en que una app de primera se nota viva y una barata se nota rígida.

Esta spec pone movimiento corto en ocho momentos, siempre para decir qué ha pasado, nunca de adorno, y siempre con «reducir
movimiento» respetado.

## Historias

### 1. Lo que haces se nota (P1)

1. **Chat:** al enviar, tu mensaje entra desde abajo; los primeros mensajes sugeridos se apagan cuando empiezas a escribir.
2. **Estrellas al valorar:** se encienden una tras otra hasta la que tocas, cada una con un pequeño rebote.
3. **Elegir en un formulario:** la especie, el tamaño o el servicio que eliges cambia de color con transición, y el dibujo
   elegido da un pequeño salto.
4. **«Guardado»:** al guardar el perfil, la oferta o una mascota sale un aviso verde con una marca de hecho que se va solo a
   los dos segundos. Un lector de pantalla lo lee.

### 2. Lo que cambia se ve cambiar (P2)

5. **Total al pedir una reserva:** al cambiar días o mascotas, la cifra nueva entra deslizándose en lugar de saltar.
6. **Estado de una reserva:** cuando cambia (por ejemplo, de «Solicitada» a «Aceptada»), su etiqueta cambia de color con
   transición y un pequeño rebote.

### 3. Las pantallas tranquilas respiran (P3)

7. **Fotos en la ficha del cuidador:** entran una tras otra, como las listas.
8. **Estados vacíos:** el dibujo flota suave, como el de la portada.

## Reglas

- Todo con las piezas de `components/motion.tsx` (o piezas nuevas en ese archivo), con muelle y corto: nada dura más de
  400 ms, salvo el aviso de «Guardado», que se queda dos segundos.
- Con «reducir movimiento» no se mueve nada: lo que cambia cambia sin transición, y el aviso de «Guardado» sale y se va sin
  deslizarse.
- Nada se mueve en bucle salvo el dibujo de un estado vacío, que ya flota así en la portada.
- La web pregenerada y la primera pintura no cambian: lo que entra al cargar no se anima en el primer render del servidor.
- Se mira en la web y en Android.

## Cómo se mide

- **SC-1:** cada animación funciona en la página de la spec antes de programarla, y el product owner la aprueba.
- **SC-2:** una prueba de navegador comprueba el aviso de «Guardado» (sale, se lee y se va) y que con «reducir movimiento»
  las pantallas tocadas pasan las pruebas de siempre; la del aviso falla antes del cambio.
- **SC-3:** axe sin fallos en las pantallas tocadas.

## Casos límite

- Guardar dos veces seguidas: un solo aviso, que vuelve a contar sus dos segundos.
- Guardar y salir de la pantalla: el aviso se ve en la pantalla a la que vuelves (el perfil vuelve a la cuenta).
- Un total que cambia muy rápido (tocar varios días seguidos): la cifra final es siempre la correcta; la animación no
  enseña cifras intermedias falsas.

## Fuera de alcance

- La foto que pasa de la tarjeta a la ficha del cuidador (descartada en la 013 hasta subir Reanimated a 4.8).
- Sonidos y vibraciones nuevas.
- Animaciones en el panel de administración.

## Comparación (principio XII)

Airbnb anima la elección de fechas y el total al reservar, y confirma con un aviso breve al guardar en favoritos; Rover
confirma al guardar el perfil con un aviso arriba. Los dos dejan quietas las pantallas de lectura. Esta spec sigue esa
pauta: movimiento donde la persona hace algo, quietud donde lee.
