# Plan 039: Salir sin completar el perfil

Estado: **borrador, pendiente de aprobación** del product owner.

## Decisiones

- **D1. La API no cambia:** cerrar sesión, descargar y borrar ya funcionan sin perfil.
- **D2. Una sola forma de salir:** lo que hace hoy «Cerrar sesión» en `features/account/menu.tsx` pasa a una pieza que usan el menú
  y el formulario.
- **D3. Solo sin perfil:** el correo, «Mis datos» y «Cerrar sesión» salen bajo «Guardar» cuando `profile` está vacío.

## Constitución

- I: no toca el dominio ni la API. IV: acerca a la persona a sus derechos sobre sus datos; no se guarda nada nuevo.

## Pruebas

- Primero, en el navegador: salir, llegar a «Mis datos» y volver, borrar la cuenta, y que «Editar perfil» no cambia.
- A mano en Android: salir desde el formulario.
