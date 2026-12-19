# Plan de la spec 022: Libro mayor del dinero

Estado: **aprobado el 2026-12-18** por el product owner, con las correcciones de la revisión de coherencia (`/speckit-analyze`).
La enmienda de ese día (D9) también está aprobada.

Sin dependencias nuevas, sin pantallas y sin cambios en la API pública (no hay que regenerar el cliente). Una tabla nueva,
`ledger_entry`, con su migración y sus disparadores. Lo que se toca: el módulo `payments` y el adaptador de `disputes` que hoy mueve
el dinero de una disputa (`moveMoney` en `drizzle-dispute-repository.ts`).

## Decisiones

**D1. Una tabla de asientos junto a la de pagos, que no se sustituye.** `payment` sigue siendo el estado actual que leen la app, el
panel y las reglas (spec, «Supuestos»). `ledger_entry` es la historia: solo se inserta. Rehacer `payment` como una vista calculada
desde el libro sería más puro, pero cambiaría todas las consultas que hoy leen `payment.status` (disputas, borrado de cuentas,
valoraciones) sin ganar nada que la comprobación diaria (D6) no dé ya.

**D2. La forma del asiento** (FR-001, FR-002, FR-007):

| Columna        | Qué guarda                                                                                                            |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| `id`           | UUID.                                                                                                                 |
| `booking_id`   | La reserva. **Sin clave foránea**, como `dispute_decision`: borrar la reserva no puede llevarse el asiento (FR-006).  |
| `kind`         | `held` (cobro retenido), `payout` (al cuidador), `fee` (comisión), `refund` (al dueño), `correction`.                 |
| `amount_cents` | Entero, `CHECK (amount_cents > 0)`. Un movimiento de cero no se escribe.                                              |
| `currency`     | `'EUR'`, con `CHECK` sobre la lista de divisas admitidas (hoy solo esa).                                              |
| `reference`    | La referencia de la pasarela: el cobro al que pertenece el movimiento.                                                |
| `cause`        | Por qué: `checkout`, `due` (terminó el plazo de reclamar), `cancellation`, `dispute`, `duplicate`, `late`, `opening`. |
| `decision_id`  | La decisión de disputa que lo causó, si la hay (`dispute_decision.id`).                                               |
| `corrects`     | En una corrección, el asiento que compensa.                                                                           |
| `created_at`   | Cuándo se escribió.                                                                                                   |

Ni nombres, ni correos, ni identificadores de cuentas: la reserva basta, y al borrar una cuenta pasa a la cuenta anónima (002).

**D3. Solo inserción, en la base de datos** (FR-006). Igual que `dispute_decision` (migración 0016): una función que lanza
`ledger_entry is append-only` y disparadores `BEFORE UPDATE OR DELETE` (por fila) y `BEFORE TRUNCATE` (por sentencia). Así lo rechaza
también quien entra a mano con el usuario de la API. Quitar el disparador exige cambiar el esquema, y eso solo pasa por una migración
revisada en una pull request.

**D4. Una vez cada movimiento** (FR-005). Índice único sobre `(reference, kind)` para todo lo que no sea corrección, y sobre
`corrects` para las correcciones. Con las reglas de hoy cada cobro se retiene, entrega, cobra comisión y devuelve como mucho una vez,
así que la pareja basta. Se inserta con `ON CONFLICT DO NOTHING`: si la pasarela avisa dos veces o el barrido se repite, el segundo
intento no escribe nada y no falla.

**D5. Qué asientos escribe cada camino** (FR-003, FR-004). Las cantidades salen de una función pura del dominio,
`domain/ledger.ts`, que recibe el pago y lo que se decidió y devuelve los asientos, quitando los de cero. Así la usan el módulo de
pagos y el de disputas, que ya importa `divide` de ese dominio.

| Camino                                                        | Dónde                                             | Asientos                                     | Misma transacción que            |
| ------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------- | -------------------------------- |
| La pasarela confirma el cobro, o la simulada cobra al momento | `confirm` y `add` con `held`                      | `held`                                       | el paso de `pending` a `held`    |
| Termina el plazo de reclamar                                  | `close('released')`                               | `payout`, `fee`                              | el cierre del pago               |
| Cancelación                                                   | `close(status, settled)`                          | `refund`, `payout`, `fee`                    | el cierre del pago               |
| Disputa decidida, o revisada                                  | `moveMoney`                                       | `refund`, `payout`, `fee`, con `decision_id` | el cierre del pago y la decisión |
| Pagó dos veces                                                | `notified`, tras la devolución                    | `held` y `refund`, causa `duplicate`         | — (no cambia ningún pago)        |
| Pagó tarde y las fechas ya no están libres                    | `notified`, con `abandon`, antes de la devolución | `held` y `refund`, causa `late`              | el borrado del pago pendiente    |

Hoy `close` y `moveMoney` hacen un `UPDATE … RETURNING`. Pasan a una transacción que actualiza, lee lo devuelto y escribe los asientos
con esas mismas cifras. Si el pago ya no estaba retenido, no se escribe nada. `finish` (el cierre cuando pasa el plazo de pedir
revisión) no recibe la decisión: busca la de la primera ronda para rellenar `decision_id`.

**Pago tardío:** `abandon` y sus asientos van en una transacción, y la devolución después. Así la causa siempre es `late`: si la API
cae antes de devolver, Stripe repite el aviso (reintenta lo que no recibió un 2xx), el pago pendiente ya no está, `notified` lo trata
como duplicado y devuelve, y sus asientos `duplicate` no se escriben porque los de `late` ya ocupan `(reference, kind)` (D4).
`abandon` gana los datos del cobro (referencia e importe) para ello.

**Pago duplicado:** no hay estado de pago que cambiar, así que escribe después de que la pasarela confirme la devolución. Si la API
cae entre las dos, el aviso se repite, la devolución también sin efecto (ya es idempotente) y los asientos se escriben esa vez. El
puerto `PaymentRepository` gana `returned(bookingId, reference, amountCents, cause)` para ello.

**D6. La comprobación diaria** (FR-009). Una consulta compara cada pago no pendiente con la suma de sus asientos por tipo:
`held` = `amount_cents`, y en los cerrados `payout` + `fee` + `refund` = `held`, con `payout`, `fee` y `refund` iguales a los de
`payment`. Las correcciones restan de su tipo. Los cobros con causa `duplicate` o `late` se comprueban aparte: su `refund` iguala a su
`held`. Lo que no cuadre va al registro de errores (`console.error`, que ya avisa, 012 T013) con el id de la reserva y la diferencia en
céntimos. Corre una vez al día, a las cinco en Madrid, con el mismo patrón que el barrido de fotos de `MediaModule`. Lo pueden hacer
dos copias de la API a la vez: solo lee.

**D7. Apertura** (FR-008). La misma migración inserta, para cada pago que no esté `pending`, los asientos que su estado ya dice:
`held` por `amount_cents`, y si está cerrado, `payout`, `fee` y `refund` con sus columnas, todos con causa `opening` y la
`reference` del pago. Las devoluciones pasadas por pagos duplicados o tardíos no se pueden reconstruir, porque no se guardaron: quedan
fuera, y el libro empieza a contarlas desde la migración.

**D8. Correcciones.** No hay pantalla ni caso de uso para escribirlas: la spec solo pide que se pueda corregir sin borrar. La tabla y
la comprobación diaria las admiten. Si hiciera falta una, se escribiría con una migración revisada, que deja constancia en git de
quién y por qué.

**D9. Un pago sujeta su reserva** (FR-011, enmienda tras T008). La clave de `payment.booking_id` pasa de `ON DELETE CASCADE` a
`ON DELETE RESTRICT`. Comprobado antes de proponerlo: el código no borra reservas; al borrar una cuenta,
`keepWhatTheLawRequires` pasa a la cuenta anónima toda reserva con pago antes de borrar al usuario, así que la cascada de
`user` → `booking` ya no llega a ninguna con pago; y `TRUNCATE … CASCADE` de las pruebas no mira la acción de la clave. Solo
cambian dos pruebas que borran a mano una reserva con dinero (`dispute.e2e.spec.ts` y `ledger-migration.e2e.spec.ts`): ahora
esperan el rechazo. Además cierra una carrera: un pago que llegase mientras se borra la cuenta haría fallar el borrado entero en
vez de perderse sin aviso.

## Cómo cumple la constitución

- **I. La spec va primero:** spec aprobada el 2026-12-18; este plan espera su aprobación, y las tareas pasan `/speckit-analyze`
  antes del código.
- **II. El dinero es sagrado:** es el motivo de la spec. Céntimos enteros con divisa (D2), solo inserción en PostgreSQL (D3),
  idempotencia (D4).
- **III. Hexagonal:** la regla de los asientos vive en `payments/domain/ledger.ts`, sin dependencias. El adaptador de disputas
  escribe en `ledger_entry`, tabla de otro módulo, porque tiene que ir en la misma transacción que la decisión y el cierre del pago:
  esta es la excepción que el principio III pide dejar escrita en el plan.
- **IV. Probar lo que puede hacer daño:** test antes del código para `domain/ledger.ts`; integración con Postgres real para cada
  camino de D5, para el rechazo de cambios y borrados y para la repetición de avisos; y una prueba de migración que comprueba que los
  pagos existentes siguen iguales y que la apertura cuadra.
- **V. Contratos compatibles:** la API no cambia.
- **VII. Privacidad:** los asientos no llevan datos personales (D2) y el aviso del registro tampoco (D6).
- **IX. No construir antes de tiempo:** sin colas, sin librerías y sin pantallas; las correcciones sin caso de uso (D8).
- **Revisión de seguridad:** la spec toca dinero, así que lleva una tarea propia.

## Riesgos

- **Un camino del dinero que no escribe asientos**, porque se añade otro mañana: lo detecta la comprobación diaria (D6) el mismo día.
  Además, la tarea de revisión busca todo `update(payment)` y `delete(payment)` del código.
- **El dueño de la base de datos puede quitar el disparador.** Es así en todas las tablas de solo inserción del proyecto; lo frena
  que el cambio de esquema solo entra por una migración revisada.
- **En el pago tardío el libro se adelanta a la pasarela** (D5): si la devolución fallara siempre, el libro diría devuelto algo que
  no lo está. Stripe reintenta el aviso durante días y cada fallo queda en el registro de errores; la comparación con los informes
  de Stripe (fuera de alcance, con la 008b) lo cerraría del todo.
- **El orden pasarela → base de datos** de D5 no es nuevo: la pasarela ya se llama antes de cerrar el pago y es idempotente. El libro
  no lo empeora.
