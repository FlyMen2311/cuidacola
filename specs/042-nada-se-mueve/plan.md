# Plan 042: Nada se mueve al cargar

Estado: **aprobado el 2026-12-23** por el product owner.

## Decisiones

- **D1. La API no cambia.** Es solo cómo se pinta `BookingDetail`.
- **D2. Lo que depende de una respuesta espera a esa respuesta:** en una reserva terminada, las líneas «Valoraciones» y «Ayuda con esta
  reserva» salen juntas cuando la valoración y la disputa han contestado o fallado. Mientras, dos huecos en gris (`Skeleton`).
- **D3. El botón principal, igual:** el de valorar guarda su sitio hasta saber si toca valorar.
- **D4. Solo la primera vez:** al volver a pedir los datos, lo que había sigue en pantalla.
- **D5. «Tu oferta»:** primero se busca qué empuja los 32 píxeles; después, el mismo arreglo.

## Constitución

- I: no toca el dominio ni la API. IV: no se guarda nada nuevo.

## Pruebas

- Primero, en el navegador: se retiene cada respuesta, se anota dónde está cada botón visible, se suelta y se comprueba que sigue ahí.
- Pulsar «Ayuda con esta reserva» mientras llega la valoración la abre.
- Una respuesta que falla quita su hueco y deja el aviso.
