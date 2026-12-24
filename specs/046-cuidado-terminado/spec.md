# Spec 046: Cuando termina el cuidado

Estado: **aprobada el 2026-12-24** por el product owner, con su plan.
Depende de la 008b (pagos), la 009 (valoraciones), la 010 (disputas) y la 044 (correos claros).

## Qué y para qué

Al terminar un cuidado empiezan dos plazos, 14 días para valorar y 2 para reclamar, y nadie los dice fuera de la app. Quien no vuelve
a entrar no valora, y las valoraciones son lo que ayuda a los demás a elegir. Tampoco se dice al cuidador que su dinero ha salido.

## Historias

### 1. Los dos saben que pueden valorar (P1)

- **Dado** que ayer terminó un cuidado pagado, **entonces** cada parte recibe por la mañana un correo, uno solo, con hasta qué día puede
  valorar y un enlace a la reserva.
- **Dado** que soy el dueño, **entonces** el correo dice también hasta qué día puedo pedir ayuda si algo fue mal.
- **Dado** que ya valoré, **entonces** no lo recibo.

### 2. El cuidador sabe que su dinero ha salido (P1)

- **Dado** que se me entrega el dinero de una reserva, **entonces** recibo un correo con la cantidad y de qué reserva es.
- **Dado** que se canceló y me corresponde una parte, **entonces** el correo dice esa parte.

## Requisitos

- FR-001 Cada correo sale una vez, aunque el repaso se repita o haya varios servidores.
- FR-002 Si hay una disputa abierta, no se invita a valorar ni se dice que el dinero ha salido.
- FR-003 No se dice si la otra parte ya ha valorado (009, FR-003), ni se pide una nota buena.
- FR-004 Se invita a valorar una vez y nunca más: sin recordatorios.
- FR-005 No se promete cuándo llega el dinero al banco: depende de Stripe y del banco.
- FR-006 Al publicar esto no salen correos de cuidados antiguos.
- FR-007 Valen las reglas de la 044. Los plazos y el reparto del dinero no cambian.

## Fuera

- Avisos en el teléfono, y elegir qué correos recibir.
- El dinero que se reparte al decidir una disputa: ese correo ya existe.
