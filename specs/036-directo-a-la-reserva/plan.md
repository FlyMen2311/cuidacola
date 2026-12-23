# Plan 036: Directo a la reserva

Estado: **aprobado el 2026-12-23** por el product owner.

## Decisiones

- **D1. El destino es la reserva:** la ficha manda a `/sign-in` con `next=/book?sitter=<id>`, en vez de con la ficha. `/book` ya
  vuelve a la ficha con «Volver» y ya pide el perfil si falta.
- **D2. El destino no se pierde:** `/sign-in` ya lo pasa a `/sign-up`, que hoy lo ignora. Lo usará para Google, para el enlace del
  correo de confirmación y para volver a `/sign-in`. Siempre por `nextPath`, que solo admite rutas de la app (FR-001).
- **D3. Perfil y primera mascota:** `/book` manda a `/profile` con el mismo `next`, y al guardar un perfil nuevo se sigue ahí. Sin
  mascotas, `/book` lleva a añadir la primera con `next`, y al guardarla sale el botón para seguir con la reserva.
- **D4. El propio cuidador:** `/book` con uno mismo redirige a su ficha (FR-003).
- **D5. Nombre de mascota:** se quita el límite de una línea en `pet-card.tsx`.

## Constitución

- **IV. Se prueba lo que puede hacer daño:** pruebas de navegador, escritas antes, de las tres historias en móvil y ordenador, y una
  de `nextPath` con direcciones de fuera.
- **Seguridad:** el destino viaja en el enlace del correo; el servidor ya comprueba que sea de la app (`trustedOrigins`). La T002 lo
  confirma con una prueba.
- Sin cambios en la API ni en la base de datos, y sin dependencias nuevas.
