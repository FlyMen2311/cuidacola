# Spec 035: Títulos que se reconocen

Estado: **aprobada el 2026-12-23** por el product owner, con su plan.
Depende de la 026 (formularios por partes) y la 034 (una pregunta que se oye), en uso.

## Qué y para qué

Quien usa un lector de pantalla se mueve por una página saltando de título en título, como los demás hojean con la vista. En la
web, varias secciones se ven como títulos pero el lector no las reconoce: hay que recorrerlo todo para encontrarlas. En «Tu oferta»
pasa lo contrario: sus cuatro partes se leen como si cada una fuera el título de la página.

Medido el 2026-12-22 en la web, en móvil y ordenador. El revisor automático no detecta este tipo de fallo.

## Historias

### 1. Saltar de sección en sección (P1)

- **Dada** cualquier pantalla de la web, **entonces** cada sección que se ve con un título se reconoce como título. Hoy faltan
  «Quién eres», «Dónde estás» y «Contacto» al editar el perfil, las dos partes de la mascota, «Valoraciones» en la ficha de un
  cuidador, «Cómo funciona» en la portada, «Denunciar un problema» y la pregunta al cancelar una reserva.
- **Dada** cualquier pantalla de la web, **entonces** hay un solo título principal, el de la página, y las secciones van por debajo.

## Reglas

- FR-001 No cambia nada de lo que se ve, ni los textos.
- FR-002 Un nombre, un precio o una inicial en letra grande no es un título.
- FR-003 En la app de Android e iOS las secciones también se anuncian como títulos, que allí no tienen nivel.

## Fuera de alcance

- Que cada cuidador de la búsqueda o cada reserva de la lista sea un título: ya son botones con su nombre.

## Cómo sabremos que funciona

- SC-001 En las pantallas principales, un solo título principal, y ningún título de sección sin reconocer.
