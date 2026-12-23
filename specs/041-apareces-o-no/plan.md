# Plan 041: ¿Apareces en las búsquedas?

Estado: **aprobado el 2026-12-23** por el product owner.

## Decisiones

- **D1. Para la línea, la API no cambia:** la app ya sabe si hay foto, oferta y medidas del equipo.
- **D2. Una regla pura:** una función en `features/sitter` recibe la foto, la oferta y la medida, y devuelve «se te ve», «no, y falta
  esto» o «no se sabe». Sigue lo que pide `drizzle-sitter-repository.ts`.
- **D3. Un solo sitio:** la línea va arriba en `SitterRows`, que comparten el móvil y el menú del ordenador.
- **D4. Al guardar:** la historia 2 usa la misma regla.
- **D5. El código postal:** `PUT /me/profile` responde 422 `UNKNOWN_POSTAL_CODE`, el mismo error que ya da la búsqueda, si no está en
  `postal_area`. La app lo enseña en el campo y lleva a él. No cambia la forma de la petición ni de la respuesta.

## Constitución

- I: la comprobación está en la aplicación, con su puerto; el dominio no cambia. IV: no se guarda nada nuevo.

## Pruebas

- Primero, la regla, caso a caso.
- En el navegador: cuenta nueva sin nada, solo con oferta, con las dos y suspendida; y que la búsqueda dice lo mismo que la línea.
- El código postal: en la API, uno que no existe no se guarda y lo anterior sigue; en el navegador, el aviso sale en su campo.
