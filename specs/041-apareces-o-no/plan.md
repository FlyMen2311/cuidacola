# Plan 041: ¿Apareces en las búsquedas?

Estado: **borrador, pendiente de aprobación** del product owner.

## Decisiones

- **D1. La API no cambia:** la app ya sabe si hay foto, oferta y medidas del equipo.
- **D2. Una regla pura:** una función en `features/sitter` recibe la foto, la oferta y la medida, y devuelve «se te ve», «no, y falta
  esto» o «no se sabe». Sigue lo que pide `drizzle-sitter-repository.ts`.
- **D3. Un solo sitio:** la línea va arriba en `SitterRows`, que comparten el móvil y el menú del ordenador.
- **D4. Al guardar:** la historia 2 usa la misma regla.

## Constitución

- I: no toca el dominio ni la API. IV: no se guarda nada nuevo.

## Pruebas

- Primero, la regla, caso a caso.
- En el navegador: cuenta nueva sin nada, solo con oferta, con las dos y suspendida; y que la búsqueda dice lo mismo que la línea.
