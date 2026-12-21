# Plan 026: Formularios del móvil

Estado: **aprobado el 2026-12-21** por el product owner («si»), junto con la spec.

## Contexto técnico

- App Expo (web y nativa), estilos con Uniwind y los tokens de `packages/design-tokens/theme.css`. No cambia la API.
- Las piezas ya existen desde la 024: `SpeciesPicker` y `SizePicker` (`features/pets/pet-pickers.tsx`), la tarjeta en dos
  partes del formulario de mascota y `Part` en la oferta (`app/sitter.tsx`). Hoy solo se usan con `useDesktop()`.

## Decisiones

### D1. Mascota (historia 1)

- `app/pet.tsx` arma una sola tarjeta (`form`) y la usan los dos tamaños. El ordenador la pone con la vista previa al lado
  (`side`); el móvil pone encima la foto y sus botones (si edita) y debajo la tarjeta y «Borrar mascota».
- Se quitan del móvil los `ChipGroup` de especie y tamaño; quedan los selectores del ordenador.

### D2. Oferta (historia 2)

- `Part` pinta siempre su tarjeta: deja de depender de `desktop`. Las fotos de tu casa siguen arriba en el móvil (`GalleryCard`).

### D3. Perfil (historia 3)

- `features/profile/profile-form.tsx` agrupa sus campos en tres partes (`fields.who`, `fields.where`, `fields.contact`). Al
  editar van en una tarjeta con su título y una línea entre partes, y «Guardar» al final, del ancho de su texto. Una cuenta
  nueva (`isNew`) sigue con los campos sueltos y el botón a todo lo ancho, como hoy.
- Textos nuevos en `es.json`: `profile.partWho` «Quién eres», `profile.partWhere` «Dónde estás», `profile.partContact`
  «Contacto».

## Cómo cumple la constitución

- I: spec y plan aprobados antes del código; las capturas de la maqueta salen de una versión de prueba que no se guarda hasta
  la aprobación.
- IV: la prueba de navegador del móvil (SC-2) se escribe primero y se ve fallar.
- Accesibilidad: axe en las tres pantallas, en móvil y ordenador. Los títulos de parte son texto, no encabezados nuevos que
  cambien el orden de lectura.

## Riesgos

- Pruebas que buscan la especie por «Perro» como casilla de texto: el selector de dibujos usa el mismo nombre accesible, pero
  se revisan todas las que tocan el formulario de mascota en el móvil.
