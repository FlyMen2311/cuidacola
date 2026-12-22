# Plan 028: Quién levanta una suspensión

Estado: **aprobado el 2026-12-22** por el product owner, con la excepción de la versión de la API (V).

## Decisiones

- **D1. Tabla propia, `suspension_lift`:** `id`, `suspension_id`, `lifted_by`, `reason`, `lifted_at`. Sin claves foráneas, como
  `appeal_decision`, para que el registro sobreviva a las cuentas. Un índice único por suspensión asegura un solo registro.
- **D2. Solo se añade:** los mismos disparadores que `appeal_decision` rechazan cambiar, borrar y vaciar.
- **D3. Una transacción:** el registro se escribe en la misma que pone `lifted_at`, y solo si la levantó esta petición.
- **D4. La API pide el motivo:** `PUT /admin/suspensions/:id/lift` recibe `reason`, con la validación de las demás decisiones, y
  toma quién de la sesión. Se regenera el cliente.
- **D5. En el panel**, el botón despliega el campo del motivo y «Levantar la suspensión» o «Cancelar». Una sola pieza para las dos
  pantallas que hoy repiten el mismo código (`reports.tsx` y `profiles.tsx`).

## Constitución

- **IV. Se prueba lo que puede hacer daño:** API (motivo obligatorio, quién, dos a la vez, no se puede cambiar) y navegador
  (levantar desde el panel), con la prueba escrita antes.
- **V. Contratos compatibles, con una excepción que se aprueba con este plan:** `reason` pasa a ser obligatorio, un cambio
  incompatible que pediría versión nueva de la API. Se hace en `/v1` porque la app aún no está publicada (012 pendiente) y esa
  ruta solo la llama el panel, que se despliega junto con la API.
- **VII. Privacidad y confianza desde el diseño:** el motivo es interno y se guarda un identificador, no el nombre.
- **IX. No construir antes de necesitarlo:** sin pantalla de historial.
