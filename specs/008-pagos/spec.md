# Spec 008: Pagos retenidos

Estado: aprobada por la autorización general del 2026-12-11. **Primera parte con pasarela simulada**:
no se mueve dinero real. Cuando haya claves de Stripe, solo cambia el adaptador de la pasarela.

## Qué y para qué

El dueño paga al aceptarse la reserva; el sistema retiene el dinero hasta que termina el cuidado y
entonces se lo entrega al cuidador, menos la comisión. Si se cancela antes, se devuelve todo.

## Historias

### 1. Pagar (P1)

1. **Dada** una reserva aceptada que aún no ha empezado, **cuando** el dueño paga, **entonces** el
   dinero queda retenido y ambos lo ven.
2. **Dado** que ya está pagada, **entonces** no se puede pagar otra vez.

### 2. Cobrar el cuidador (P1)

1. **Dado** dinero retenido, **cuando** termina la reserva, **entonces** se entrega al cuidador
   (total menos comisión) y ambos lo ven como «entregado».

### 3. Devolver (P1)

1. **Dado** dinero retenido, **cuando** cualquiera cancela antes del inicio, **entonces** se devuelve
   entero al dueño.

## Reglas

- FR-001 Solo el dueño paga, solo si la reserva está aceptada y su primer día no ha pasado.
- FR-002 Comisión del 15 % sobre el total, redondeada al céntimo; el resto es para el cuidador.
- FR-003 El importe es el total de la reserva en el momento de pagar y no cambia después.
- FR-004 Entrega y devolución se hacen solas (cada 5 minutos y al consultar la reserva), una sola vez
  por pago aunque el proceso se repita.
- FR-005 Una reserva pagada y aceptada que termina sin cancelarse se entrega; los problemas se
  tratan con denuncias (011) y, más adelante, disputas (010).
- FR-006 Mientras la pasarela sea simulada, la API lo indica y la app avisa de que no se cobra
  dinero real.

## Fuera de alcance

Stripe real y alta del cuidador para cobrar, facturas, devoluciones parciales, disputas (010).
