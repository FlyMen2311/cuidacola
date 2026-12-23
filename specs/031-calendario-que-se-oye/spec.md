# Spec 031: Un calendario que se oye

Estado: **aprobada el 2026-12-22** por el product owner, con su plan.
Depende de la 006 (reservas) y la 027 (movimiento), en uso.

## Qué y para qué

Al pedir una reserva en la web, los días elegidos se ven en verde y amarillo, pero un lector de pantalla no dice cuáles son: cada
día suena igual antes y después de pulsarlo. Tampoco avisa al cambiar de mes. Es el paso más importante de la app, y quien no ve
no puede comprobar qué días está pidiendo. En la web del móvil, la barra de abajo tampoco dice en qué pestaña estás.

Encontrado el 2026-12-22 al probar el panel del equipo (030). El revisor automático no detecta este tipo de fallo.

## Historias

### 1. Saber qué días he elegido (P1)

- **Dado** el calendario, **cuando** elijo un día con un lector de pantalla, **entonces** oigo que está elegido.
- **Dado** un tramo de varios días, **entonces** cada día del tramo se lee como elegido, y los de fuera no.
- **Dado** que cambio de mes, **entonces** oigo el nombre del mes nuevo.

### 2. Saber en qué pestaña estoy (P2)

- **Dada** la barra de abajo en la web del móvil, **entonces** la pestaña abierta se lee como elegida.

## Reglas

- FR-001 No cambia nada de lo que se ve, ni qué días se pueden elegir.
- FR-002 En la app de Android e iOS se sigue anunciando como hoy.

## Fuera de alcance

- Moverse por el calendario con las flechas del teclado: hoy se recorre con el tabulador.

## Cómo sabremos que funciona

- SC-001 Con dos días elegidos, exactamente esos días, y los de en medio, se anuncian como elegidos.
