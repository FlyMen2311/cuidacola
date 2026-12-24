# Plan 049: «Hazte cuidador» lleva a hacerse cuidador

Estado: **aprobado el 2026-12-24** por el product owner.

## Decisiones

- **D1. La portada enlaza a `/sitter`** cuando hay sesión. Sin sesión sigue yendo a `/sign-up?intent=sitter`.
- **D2. `/sitter` decide qué enseñar:** la oferta a quien ya es cuidador; la pantalla nueva a quien no lo es, en vez de mandarle a
  «Cuenta»; y a quien no tiene perfil, el perfil con `intent=sitter`, que ya termina en la oferta.
- **D3. El botón usa lo que ya existe** (`updateSitter`) y vuelve a cargar la cuenta: la misma dirección pasa a enseñar la oferta.
- **D4. No cambian** la API ni la base de datos.

## Constitución

- IV: pruebas en el navegador, en móvil y escritorio. VI: una acción principal, textos en `es.json`, tokens del tema y error
  anunciado. VII: no se pide ni se enseña ningún dato nuevo.

## Pruebas

- Primero, de navegador, en móvil y ordenador: los cuatro casos de la historia, que visitar la pantalla no activa nada, y el fallo al
  activar con su reintento. Accesibilidad de la pantalla nueva.
