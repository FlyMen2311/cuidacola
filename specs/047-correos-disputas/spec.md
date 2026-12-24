# Spec 047: Los correos de una disputa dicen de qué reserva hablan

Estado: **aprobada el 2026-12-24** por el product owner, con su plan.
Depende de la 010 (disputas) y la 044 (correos claros), que los dejó fuera.

## Qué y para qué

Los cuatro correos de una disputa hablan de «una de tus reservas» y de «la otra persona». Llegan en un mal momento, con dinero
retenido y un plazo para responder: quien tiene varias reservas no sabe cuál es hasta que entra.

## Historias

### 1. Sé qué reserva es y con quién (P1)

- **Dado** que recibo un correo de una disputa, **entonces** empieza por el servicio, el nombre de pila y los días, como los demás
  correos de una reserva: «Paseos con Nora, lunes, 28 de diciembre.»

### 2. El asunto dice qué ha pasado (P1)

- **Dado** que Nora abre una disputa, **entonces** el asunto es «Nora ha abierto una disputa: puedes dar tu versión».
- **Dado** que Nora responde a la mía, **entonces** es «Nora ha dado su versión de la disputa».
- **Dado** que se decide, **entonces** es «Hemos decidido la disputa de tu reserva con Nora».
- **Dado** que Nora pide revisar la decisión, **entonces** es «Nora ha pedido revisar la decisión de la disputa».

## Requisitos

- FR-001 De la otra persona, solo el nombre de pila. Ni el motivo de la disputa ni lo que escribe cada parte salen en el correo. El
  motivo de la decisión, que escribe el equipo, sigue saliendo (010).
- FR-002 Los plazos, los importes y lo que explica cada correo no cambian.
- FR-003 No se escribe a una cuenta borrada.
- FR-004 Si la otra cuenta ya no existe, se dice «el dueño» o «el cuidador».

## Fuera

- Correos nuevos, cambios en los plazos y los correos de las denuncias.
