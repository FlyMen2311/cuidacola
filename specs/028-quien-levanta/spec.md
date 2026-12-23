# Spec 028: Quién levanta una suspensión

Estado: **aprobada el 2026-12-22** por el product owner, con su plan. Ese día pidió escribirla («si sigue»).
Depende de la 011 (denuncias, suspensiones y revisiones) y la 018 (denunciar una ficha), en uso.

## Qué y para qué

Cada decisión del panel deja escrito quién la tomó y por qué, y ese registro no se puede cambiar ni borrar. Falta una:
levantar una suspensión con el botón «Levantar la suspensión». Hoy basta con pulsarlo, y solo queda guardada la hora. Si una
cuenta peligrosa vuelve a estar activa, nadie puede saber quién lo decidió ni con qué motivo.

## Historias

### 1. Levantar una suspensión pide un motivo (P1)

- **Dado** el caso de una persona suspendida, **cuando** pulso «Levantar la suspensión», **entonces** se me pide el motivo antes
  de hacerlo, y puedo echarme atrás.
- **Dado** que lo dejo vacío, **entonces** no se levanta y se me dice qué falta.
- **Dado** que lo confirmo, **entonces** la cuenta vuelve a estar activa y la persona recibe el mismo correo que hoy.

### 2. Se puede saber después quién lo hizo (P1)

- **Dada** una suspensión levantada así, **entonces** queda guardado quién la levantó, cuándo y el motivo.
- **Dado** ese registro, **entonces** nadie lo puede cambiar ni borrar desde la aplicación, y sigue ahí aunque se borre la cuenta.

## Reglas

- FR-001 El motivo es obligatorio y sigue las mismas reglas que el de las demás decisiones del panel.
- FR-002 Quién, cuándo y motivo se guardan a la vez que se levanta la suspensión: o las dos cosas o ninguna.
- FR-003 Si dos administradores la levantan a la vez, solo cuenta el primero y solo queda un registro.
- FR-004 La persona suspendida no ve el motivo ni quién decidió: es una nota interna. Su correo no cambia.
- FR-005 Vale igual en los dos sitios que tienen el botón: las denuncias de personas y las de fichas.

## Fuera de alcance

- Las suspensiones que ya se levantaron: no se sabe quién fue y no se inventa.
- Levantarla al decidir una revisión: eso ya guarda quién y por qué (011).
- Una pantalla con el historial de decisiones.

## Cómo sabremos que funciona

- SC-001 El 100 % de las suspensiones levantadas con el botón tienen quién, cuándo y motivo.
- SC-002 Un intento de cambiar o borrar uno de esos registros falla siempre.
