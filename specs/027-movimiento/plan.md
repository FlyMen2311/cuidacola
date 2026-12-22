# Plan 027: Movimiento

Estado: **aprobado el 2026-12-22** por el product owner, junto con la spec («Sí, apruebo la 027»).

## Contexto técnico

- App Expo (web y nativa) con Reanimated; todo el movimiento vive en `components/motion.tsx`, que ya respeta «reducir
  movimiento» (`useReducedMotion`) y no anima lo que llega en la primera pintura de la web (`entrance`).
- No cambia la API.

## Decisiones

### D1. Dos piezas nuevas en `components/motion.tsx`

- `Bounce`: envuelve algo y, cuando su `value` cambia (no al montarse), da un rebote corto con muelle (escala 1 → 1,15 → 1,
  menos de 400 ms). Con «reducir movimiento», nada.
- `SavedNotice` y `useSaved()`: un aviso verde arriba, «Guardado» con su marca, que entra deslizándose y se va solo a los dos
  segundos. Un proveedor en `app/_layout.tsx`; `useSaved().show()` lo enseña (si ya está, vuelve a contar). Es una región viva
  (`role="status"`, `accessibilityLiveRegion="polite"`) para que un lector de pantalla lo lea. Con «reducir movimiento» sale y
  se va sin deslizarse. Sobrevive a cambiar de pantalla porque vive en el layout.

### D2. Lo que haces (historia 1)

- Guardar el perfil, la oferta o una mascota llama a `useSaved().show()` cuando la API responde bien.
- Chat: cada mensaje nuevo entra con `Rise` (los que ya estaban al abrir no, por `entrance` y porque se montan a la vez); los
  primeros mensajes sugeridos solo se enseñan con el cuadro vacío y se van con un fundido (`exiting`).
- Estrellas (`features/reviews/stars.tsx`): cada estrella va en `Bounce` con su estado encendido como `value`, con un retraso
  según su orden, así se encienden una tras otra.
- Elegir (`features/pets/pet-pickers.tsx`, `components/ui/chip-group.tsx`): el color ya cambia con transición (`useGradual`
  donde falte); el dibujo o la opción elegida va en `Bounce`.

### D3. Lo que cambia (historia 2)

- Total al pedir una reserva (`app/book.tsx`): la cifra va en una caja que, al cambiar, entra desde abajo (`key` con la cifra y
  `entering` corto). Se enseña siempre la cifra final: no hay cifras intermedias.
- Estado de una reserva (`features/bookings/status.tsx`): `StatusTag` con `useGradual('backgroundColor')` y `Bounce` con el
  estado como `value`.

### D4. Pantallas tranquilas (historia 3)

- Fotos en la ficha del cuidador: cada miniatura con `Rise` y su orden.
- `EmptyState`: el dibujo dentro de `Float`, como en la portada.

## Pruebas

- Una prueba de navegador por historia, escrita antes y vista fallar. Para el movimiento se mira el estilo en varios fotogramas
  justo después de la acción (por ejemplo, que la estrella tocada llega a una escala mayor que 1) y, con «reducir
  movimiento» emulado, que no se mueve.
- El aviso: sale con «Guardado» como `status`, se lee, y a los tres segundos ya no está; si se guarda dos veces, hay uno.

## Cómo cumple la constitución

- I: spec y plan aprobados antes del código; las animaciones se vieron funcionando en la página de la spec.
- IV: cada historia empieza por su prueba, vista fallar.
- Accesibilidad: «reducir movimiento» en todo; el aviso es una región viva; axe en las pantallas tocadas.

## Riesgos

- Medir movimiento en un navegador puede salir inestable si la máquina va cargada: se muestrea cada fotograma durante 600 ms y
  se pide solo que algún fotograma pase de 1,05. Si aun así falla a ratos, se busca la causa (principio XI), no se tapa.
