# Spec 041: ¿Apareces en las búsquedas?

Estado: **borrador, pendiente de aprobación** del product owner, con su plan.
Depende de la 004 (perfil de cuidador) y la 020 (pantallas simples).

## Qué y para qué

Para salir en las búsquedas, un cuidador necesita su foto y su oferta. Pero al apuntarse, «Cuenta» le enseña «Perfil de cuidador
activo» con el interruptor encendido, aunque no tenga ninguna de las dos. Puede creer que ya está todo hecho y esperar reservas que
no van a llegar, porque nadie le ve.

Visto el 2026-12-23 en la web, en móvil y ordenador, con una cuenta nueva.

## Historias

### 1. Saber si me ven (P1)

- **Dado** que cuido y me falta la foto o la oferta, **cuando** miro mi cuenta, **entonces** leo «Aún no apareces en las búsquedas»
  y qué me falta.
- **Dado** que tengo las dos, **entonces** leo «Apareces en las búsquedas».

### 2. Saberlo al guardar la oferta (P2)

- **Dado** que guardo la oferta y me falta la foto, **entonces** se me dice que es lo último que falta, con el camino para añadirla.

## Requisitos

- FR-001 Solo se dice «Apareces» cuando es verdad: no con una suspensión en marcha ni mientras no se sepa.
- FR-002 «Añade una foto: hará falta para aparecer» pasa a decir que hace falta ya.
- FR-003 Las fotos de la casa no cuentan como lo que falta: son un consejo.
- FR-004 Un lector de pantalla lo oye junto a las líneas de cuidador.

## Fuera

- Cambiar qué hace falta para salir en las búsquedas.
