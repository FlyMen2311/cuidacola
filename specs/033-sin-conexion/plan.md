# Plan 033: Cuando falla la conexión

Estado: **aprobado el 2026-12-22** por el product owner.

## Decisiones

- **D1. Lo cargado se queda:** en `signed-in.tsx`, el aviso de fallo solo sustituye a la pantalla si aún no había nada cargado. Si la
  sesión o la cuenta ya estaban y falla una comprobación por conexión, se sigue con lo que había. Un 401, o una respuesta sin
  sesión, lleva a entrar como hoy.
- **D2. Títulos:** las pantallas que hoy no pasan `title` a `SignedIn` (reserva, chat, pedir reserva y perfil) lo pasan, y el aviso de
  fallo usa ese título. «No podemos cargar tu cuenta» queda solo para la cuenta.
- **D3. Valoraciones:** `useSitterReviews` devuelve también el fallo y la forma de reintentar; la ficha pinta `ErrorState`.
- **D4. Búsqueda:** `search.tsx` lee `postalCode` del enlace y busca al llegar. Al buscar, en la web, pone el código postal y el
  servicio en la dirección sin añadir pasos al botón de volver. Un código postal que no es válido se ignora.

## Constitución

- **IV. Se prueba lo que puede hacer daño:** pruebas de navegador, escritas antes, que cortan la API en los tres formularios, en una
  reserva y en las valoraciones; otra con la sesión cerrada, para que D1 no enseñe nada que no deba.
- **Privacidad:** el código postal en la dirección lo ve quien reciba el enlace y queda en el historial. Es el que se buscó, no el del
  perfil: la búsqueda automática con el código del perfil no cambia la dirección.
- Sin cambios en la API ni en la base de datos, y sin dependencias nuevas.
