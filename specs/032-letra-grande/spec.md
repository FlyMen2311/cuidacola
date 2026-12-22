# Spec 032: Se lee bien con la letra grande

Estado: **aprobada el 2026-12-22** por el product owner, con su plan.
Depende de la 025 (acabado) y la 026 (formularios del móvil), en uso.

## Qué y para qué

Mucha gente usa el móvil con la letra grande o tiene uno pequeño. El 2026-12-22 se midieron 17 pantallas a 320 px de ancho y otra
vez a 390 px con la letra un 50 % mayor. Ninguna se sale por los lados ni pierde un botón, pero hay cuatro detalles que se ven mal:

- En una reserva, la palabra «Total» se monta 8 px sobre el precio.
- En la cuenta de un cuidador, «Editar mi oferta» se parte en tres líneas porque el precio ocupa la derecha.
- Un botón o un mensaje sugerido cuyo texto ocupa dos líneas lo pone pegado a la izquierda, no centrado.
- En el calendario, el mes se parte en dos líneas pegadas a la izquierda, entre las dos flechas.

## Historias

### 1. Leer sin que nada se monte (P1)

- **Dada** una reserva a 320 px, **entonces** «Total», el precio y su estado se leen uno debajo de otro sin tocarse.

### 2. Que siga pareciendo cuidado (P2)

- **Dada** la cuenta de un cuidador a 320 px, **entonces** «Editar mi oferta» cabe en una línea y su precio va debajo.
- **Dado** un botón con dos líneas, **entonces** su texto va centrado.
- **Dado** el calendario a 320 px, **entonces** el mes va centrado entre las flechas.

## Reglas

- FR-001 A 390 px o más con la letra normal, nada cambia de sitio.
- FR-002 No cambia ningún texto.

## Fuera de alcance

- Los nombres y correos muy largos, que se cortan con «…» y se leen enteros con un lector de pantalla.

## Cómo sabremos que funciona

- SC-001 A 320 px, ningún texto de la reserva se monta sobre otro.
- SC-002 A 320 px, ninguna de las pantallas principales se sale por los lados. Hoy ya se cumple; una prueba lo mantendrá.
