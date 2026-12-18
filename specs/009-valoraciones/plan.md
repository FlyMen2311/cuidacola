# Plan de la spec 009: Valoraciones y ranking

Estado: **aprobado el 2026-12-19** por el product owner, con lo que propone al final.
Es un plan **retrospectivo**: la spec se hizo sin plan el 2026-12-11 y
este documento describe, leído del código el 2026-12-19, cómo se construyó y dónde cumple o no la constitución. No cambia nada.

## Decisiones

**D1. Un módulo hexagonal `reviews`.** `domain/review.ts` guarda quién puede valorar y hasta cuándo, y la media previa del ranking
(`PRIOR_MEAN = 4.2`, `PRIOR_WEIGHT = 3`). `application/reviews.ts` escribe y lee; `adapters/` guarda con Drizzle y expone la API.
Después, la 016 y la 017 añadieron aquí las respuestas y las denuncias.

**D2. Una valoración por parte y reserva, que no cambia.** Un índice único `(booking_id, direction)` impide la segunda, también si
llegan dos a la vez, y la base de datos exige estrellas de 1 a 5. La API no tiene forma de editar una valoración; desde la 017, el
equipo sí puede retirarla u ocultar su comentario.

**D3. Ciegas hasta que valoran las dos, o pasan 14 días** (FR-003). La condición vive en un único fragmento SQL,
`database/review-visibility.ts` (`visibleReview`), que usan la ficha, la búsqueda, la descarga de datos y la nota de quien pide. Los
días se cuentan con el día de Madrid. Quien la escribió la ve siempre.

**D4. El ranking se calcula en la consulta de búsqueda** (FR-004, FR-005). La nota suavizada es
`(suma + 4,2 × 3) / (número + 3)` sobre las valoraciones visibles de quienes contrataron al cuidador. «Recomendados» ordena por esa
nota menos una estrella por cada 10 km; antes van los cuidadores no penalizados por cancelar (010).

## Cómo cumple la constitución

- **I. La spec va primero:** aprobada por la autorización general del 2026-12-11, que la constitución actual ya no admite, y sin plan
  hasta este.
- **III. Hexagonal:** sí (D1).
- **IV. Probar lo que puede hacer daño:** reglas en `domain/review.spec.ts` y `application/reviews.spec.ts`; integración en
  `test/review.e2e.spec.ts` (ciegas hasta que escriben las dos, se ven al acabar el plazo, una cada parte, solo tras el cuidado y solo
  quien participó, nunca dos a la vez, orden por nota, datos y borrado). Ver «Huecos».
- **VII. Privacidad:** quien escribe sale con nombre e inicial; las valoraciones se borran con la cuenta.

## Huecos encontrados al escribir este plan

- **Falta el recorrido de navegador del orden de la búsqueda** (historia 3, P1; principio IV: «cada historia P1 con pantalla, en el
  navegador»). Ninguna prueba elige «Mejor valorados» o «Más cercanos» en la pantalla; el orden solo se prueba por la API. Las otras
  dos historias sí tienen el suyo: `e2e/tests/bookings.spec.js` valora con 4 estrellas desde la reserva (historia 1) y
  `e2e/tests/review-reports.spec.js` abre la ficha y ve las valoraciones (historia 2).
- **Los 14 días están escritos dos veces**: en `REVIEW_WINDOW_DAYS` y, a mano, en el SQL de `visibleReview`. Hoy coinciden; si
  alguien cambia uno, la valoración se vería en un momento distinto del que se puede escribir.

Si se aprueba, propongo una tarea nueva (T004) con ese recorrido, en móvil y escritorio, y que el SQL use la misma constante.
