# Spec 034: Una pregunta que se oye

Estado: **pendiente de que la apruebe** el product owner, con su plan.
Depende de la 010 (cancelaciones), la 011 (moderación) y la 031 (calendario que se oye), en uso.

## Qué y para qué

Antes de algo importante, la app pregunta: al pulsar «Cancelar reserva», ese botón desaparece y en su lugar sale «¿Cancelar esta
reserva?», con lo que se recupera. En la web, quien usa un lector de pantalla no se entera: el botón en el que estaba ya no
existe, el lector se queda sin sitio y no lee la pregunta ni el importe.

Medido el 2026-12-22 en la web, en móvil y ordenador, con el teclado: pasa al cancelar una reserva, bloquear, denunciar un
problema, borrar una mascota y borrar la cuenta. También al echarse atrás. Quien ve la pantalla no lo nota: el tabulador sigue por
la pregunta. Valorar una reserva y denunciar un texto ya lo hacen bien. El revisor automático no detecta este tipo de fallo.

## Historias

### 1. Oír lo que se me pregunta (P1)

- **Dado** que uso la web con un lector de pantalla, **cuando** pulso un botón que abre una pregunta o un formulario en su lugar,
  **entonces** oigo la pregunta, y lo siguiente que recorro son sus opciones.
- **Dado** «Cancelar reserva», **entonces** oigo también qué pasa con el dinero antes de llegar a «Sí, cancelar».

### 2. Volver a donde estaba (P1)

- **Dado** que me echo atrás («No cancelar», «Ahora no», «Cancelar»), **entonces** vuelvo al botón que había pulsado.

## Reglas

- FR-001 Vale para todas las preguntas de este tipo: las cinco medidas, abrir una disputa, quitar una foto de tu casa y las
  decisiones del panel del equipo.
- FR-002 No cambia nada de lo que se ve, ni los textos. Con el ratón o el dedo no aparece ningún borde nuevo.
- FR-003 El sitio nunca salta solo a un botón que borra, cancela o bloquea: pulsar Intro dos veces no confirma nada.
- FR-004 En la app de Android e iOS todo sigue como hoy.

## Fuera de alcance

- Dónde queda el lector al pasar de una pantalla a otra.
- La app de Android e iOS con TalkBack y VoiceOver: hace falta probarla con un teléfono de verdad.

## Cómo sabremos que funciona

- SC-001 En cada pregunta de FR-001, al abrirla y al cerrarla, el foco está siempre en un sitio que se ve, y nunca en ninguna parte.
