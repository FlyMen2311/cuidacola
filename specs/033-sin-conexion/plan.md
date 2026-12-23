# Plan 033: Cuando falla la conexión

Estado: **aprobado el 2026-12-22** por el product owner. D4 cambiada y D5 añadida con la enmienda del 2026-12-22.

## Decisiones

- **D1. Lo cargado se queda:** en `signed-in.tsx`, el aviso de fallo solo sustituye a la pantalla si aún no había nada cargado. Si la
  sesión o la cuenta ya estaban y falla una comprobación por conexión, se sigue con lo que había. Un 401, o una respuesta sin
  sesión, lleva a entrar como hoy.
- **D2. Títulos:** las pantallas que hoy no pasan `title` a `SignedIn` (reserva, chat, pedir reserva y perfil) lo pasan, y el aviso de
  fallo usa ese título. «No podemos cargar tu cuenta» queda solo para la cuenta.
- **D3. Valoraciones:** `useSitterReviews` devuelve también el fallo y la forma de reintentar; la ficha pinta `ErrorState`.
- **D4. Búsqueda:** en la web, al buscar se guarda lo que se pidió en `sessionStorage`, y al recargar `search.tsx` lo lee y busca. Lo
  guardado que no pasa `searchSchema` se ignora. Se borra al cerrar sesión. En la app no se guarda nada: no se recarga.
- **D5. Partes de una reserva:** `useBookingPayment`, `useBookingReview`, `useDispute` y `usePayoutAccount` devuelven también el fallo si
  aún no había nada que enseñar, y su parte pinta `ErrorState`. Un 404 o un 403 no es un fallo de carga: esa parte no aparece. Si
  fallan varias a la vez sale un solo aviso, que las reintenta todas.

## Constitución

- **IV. Se prueba lo que puede hacer daño:** pruebas de navegador, escritas antes, que cortan la API en los tres formularios, en una
  reserva y en las valoraciones; otra con la sesión cerrada, para que D1 no enseñe nada que no deba.
- **Privacidad:** el código postal sigue fuera de la dirección, del historial y de los registros (020, D1). `sessionStorage` no sale del
  navegador y dura lo que la pestaña.
- Sin cambios en la API ni en la base de datos, y sin dependencias nuevas.
