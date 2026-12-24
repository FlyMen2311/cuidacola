# Spec 049: «Hazte cuidador» lleva a hacerse cuidador

Estado: **aprobada el 2026-12-24** por el product owner, con su plan.
Depende de la 004 (oferta del cuidador), la 020 (portada) y la 023 (cuenta en pantallas grandes).

## Qué y para qué

Quien ya tiene cuenta y pulsa «Hazte cuidador» en la portada no llega a donde esperaba. En el móvil sale «Cuenta», y tiene que
encontrar otro botón, «Quiero ser cuidador». En el ordenador sale «Editar perfil», sin nada que hable de cuidar. A quien ya es
cuidador le pasa lo mismo.

## Historias

### 1. Llego a donde he pulsado (P1)

- **Dado** que tengo cuenta y aún no soy cuidador, **cuando** pulso «Hazte cuidador», **entonces** veo una pantalla con ese título,
  tres frases y el botón «Quiero ser cuidador».
- **Cuando** pulso ese botón, **entonces** se abre mi oferta para rellenarla, sin pasar por otra pantalla.
- **Dado** que ya soy cuidador, **cuando** pulso «Hazte cuidador», **entonces** se abre mi oferta.
- **Dado** que no he completado el perfil, **entonces** primero lo completo, y después sigo con la oferta, como hoy.

## Requisitos

- FR-001 Abrir la pantalla no cambia nada en la cuenta: solo el botón convierte a alguien en cuidador.
- FR-002 Las tres frases dicen lo que ya es verdad en la app: tú eliges servicios, precios y días; tú aceptas o rechazas cada
  solicitud; cobras cuando termina el cuidado.
- FR-003 Si falla al activar, se dice junto al botón y se puede volver a intentar.
- FR-004 En móvil y en ordenador, con el menú de la cuenta al lado en pantallas grandes, como el resto de sus partes.
- FR-005 El botón «Quiero ser cuidador» de «Cuenta» sigue igual, y quien no tiene cuenta sigue yendo a crearla.

## Fuera

- Cambiar el texto de la portada para quien ya es cuidador.
- Cambios en el formulario de la oferta o en lo que hace falta para salir en la búsqueda.
