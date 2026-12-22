# Plan 029: Formularios que ayudan

Estado: **aprobado el 2026-12-22** por el product owner.

## Decisiones

- **D1. Al primer campo que falla:** react-hook-form ya enfoca el primero si el campo le da su `ref`. Lo dan `TextField`,
  `ChipGroup` y los selectores de la mascota.
- **D2. Un aviso junto al botón:** una pieza, `FormErrors`, para los tres formularios.
- **D3. El campo con su texto:** `aria-describedby` y `aria-invalid` en la web; `accessibilityHint` en la app.
- **D4. Autorrelleno:** `postal-code` para el código postal. El municipio se llama `address-level2` en los navegadores y
  `postal-address-locality` en Android.
- **D5. Margen:** la tarjeta de la foto del perfil pasa a `p-6`, como las de los formularios.

## Constitución

- **IV. Se prueba lo que puede hacer daño:** `form-help.spec.js`, escrita antes del cambio.
- **Accesibilidad WCAG 2.2 AA:** cada error se identifica y se lee con su campo.
- **La spec se aprueba antes del código:** el código de las historias 1 y 2 se escribió antes que esta spec, en la PR #267. Está en
  borrador y no se fusiona hasta que se apruebe.
