# Spec 011: Confianza y seguridad

Estado: primera parte (denuncias) aprobada por la autorización general del 2026-12-11. Verificación de
identidad y panel de moderación quedan para partes siguientes.

## Qué y para qué

Quien ha tratado con otra persona a través de una reserva puede denunciar un problema, para que el
equipo lo revise.

## Historias

### 1. Denunciar (P1)

1. **Dada** una reserva en la que participo, **cuando** denuncio a la otra persona eligiendo un motivo
   y, si quiero, contando qué ha pasado, **entonces** queda registrada y se me confirma.
2. **Dado** que ya he denunciado esa reserva, **entonces** no puedo denunciarla otra vez.

## Reglas

- FR-001 Solo puede denunciar quien participa en la reserva (así no se puede acosar a desconocidos).
  Se denuncia a la otra parte de la reserva.
  Excepción (016, ampliación A, FR-010): la respuesta pública a una valoración la puede denunciar cualquiera que la lea,
  porque se denuncia un texto publicado y no a una persona.
  Lo mismo con una valoración (017) y con la ficha pública de un cuidador (018). Cómo se portó alguien se sigue denunciando solo
  desde la reserva. La 018 puede acabar en la misma suspensión, con la misma revisión.
- FR-002 Motivos: `no_show` (no se presentó), `unsafe` (puso en riesgo al animal o a personas),
  `harassment` (trato abusivo), `fraud` (intento de estafa o de pagar fuera), `other`.
- FR-003 Detalle opcional de hasta 1000 caracteres. Una denuncia por persona y reserva.
- FR-004 La otra persona nunca sabe quién la ha denunciado ni ve la denuncia.
- FR-005 Las denuncias que hago salen en mis datos; se borran con mi cuenta. Las que recibo no se
  muestran, pero se conservan mientras no se borre la cuenta de quien las recibe.
- FR-006 (añadida y aprobada por el product owner el 2026-12-17) Si el equipo levanta una suspensión mientras hay una revisión
  pendiente, la revisión se cierra: sale de «Revisiones», ya no se puede decidir y la persona recibe un correo que dice que
  su cuenta vuelve a estar activa.

## Fuera de alcance (partes siguientes)

Panel de moderación y sanciones, verificación de identidad, bloquear personas.
