# Plan 034: Una pregunta que se oye

Estado: **pendiente de que lo apruebe** el product owner.

## Decisiones

- **D1. Una sola pieza:** un hook, `useAsked(open)`, que en la web lleva el foco a la pregunta al abrirse y lo devuelve al botón al
  cerrarse. Devuelve las dos referencias. En la app no hace nada (FR-004).
- **D2. Adónde va:** al bloque de la pregunta (`tabIndex={-1}`), nunca a uno de sus botones (FR-003). El bloque se nombra con su
  texto, para que se lea entero, también el importe al cancelar.
- **D3. Sin borde nuevo:** el bloque no lleva el borde del foco, porque no es algo que se pulse (FR-002). Los botones, el suyo.
- **D4. Lo que ya va bien:** valorar y denunciar un texto pasan a usar la misma pieza, sin cambiar lo que hacen.

## Constitución

- **IV. Se prueba lo que puede hacer daño:** una prueba de navegador, escrita antes, recorre con el teclado cada pregunta de FR-001:
  al abrir, el foco está en la pregunta; Intro otra vez no confirma nada; al echarse atrás, vuelve al botón.
- **Accesibilidad WCAG 2.2 AA:** criterios 2.4.3 (orden del foco) y 4.1.2 (nombre, función y valor).
- Sin cambios en la API ni en la base de datos, y sin dependencias nuevas.
