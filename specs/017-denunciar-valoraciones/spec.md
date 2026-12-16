# Spec 017: Denunciar valoraciones

Estado: **borrador** (2026-12-16), pendiente de que el product owner la apruebe y responda a las tres decisiones del final.
Antes de implementar hacen falta `plan.md` y `tasks.md`.
Depende de la 009 (valoraciones), la 011 (denuncias) y la 016 (denuncia de respuestas), todas en uso.

## Qué y para qué

Hoy se puede denunciar la **respuesta** a una valoración (016), pero no la **valoración**. Si alguien insulta al cuidador,
publica su dirección o inventa un cuidado, nadie puede avisar desde la ficha y el equipo no tiene cómo retirarlo.

El comentario va unido a una nota que cambia la media y el orden de la búsqueda. Por eso hay que evitar dos abusos:

- que una valoración falsa o conseguida con amenazas hunda a un buen cuidador;
- que un cuidador use la denuncia para **borrar críticas ciertas** y subir su nota.

## Qué exige la ley

- **Consumidores** (Real Decreto Legislativo 1/2007, artículo 20.4, cambiado por la Ley 10/2025). Hay que informar de si se
  garantiza que las reseñas son de clientes reales y de cómo se tratan. Además, el profesional valorado puede pedir que se
  elimine una reseña de quien no usó el servicio, o engañosa, si lo acredita. **Hoy la app no explica nada de esto.**
- **Competencia desleal** (Ley 3/1991, artículo 27.8). Está prohibido distorsionar reseñas para promocionar servicios: quitar
  notas malas sin una razón objetiva nos pondría en riesgo.
- **Servicios digitales** (Reglamento UE 2022/2065, artículos 16 y 17). Como en la 016: cualquiera puede avisar, y hay que dar
  motivos a quien denuncia y a quien escribió.

Los textos españoles se han leído en el BOE el 2026-12-16. La interpretación la confirma la revisión legal de la 012.

## Qué hace la competencia

- **Airbnb:** si una valoración incumple sus normas puede eliminarla con su nota. No la elimina solo porque alguien no esté de
  acuerdo con las estrellas.
- **Rover:** retira las valoraciones denunciadas que incumplen sus normas, enteras o en parte. No hemos encontrado qué pasa con
  la nota.
- **Gudog:** tiene una política de valoraciones en su ayuda, pero no la hemos podido leer. Queda pendiente.

## La idea: dos medidas distintas

| Medida                    | Cuándo                                                                                    | Qué pasa con la nota |
| ------------------------- | ----------------------------------------------------------------------------------------- | -------------------- |
| **Ocultar el comentario** | El problema está en **cómo se dice**: insultos, datos personales, publicidad              | **Sigue contando**   |
| **Retirar la valoración** | El problema es que **no es una opinión real de ese cuidado**: falsa, bajo presión o ajena | **Deja de contar**   |

Quien insulta a un cuidador que llegó tarde pierde el texto, pero su 2 sobre 5 sigue siendo su opinión. Quien amenaza con un 1
si no le devuelven dinero no está opinando.

## Historias

### 1. Denunciar una valoración (P1)

1. **Dada** una valoración que veo en una ficha, **cuando** pulso «Denunciar» y elijo un motivo, **entonces** queda registrada y
   se me confirma en pantalla y por correo, sin salir de la página. Funciona con cuenta o dejando nombre y correo.
2. **Dada** la valoración que he recibido, **entonces** también puedo denunciarla, desde la ficha o desde la reserva.
3. **Dado** que solo no estoy de acuerdo con la nota, **entonces** el formulario me dice que eso no es motivo para retirarla y,
   si aún estoy a tiempo, que puedo responderla.
4. **Dado** que ya la denuncié con mi cuenta, **entonces** se me dice y no se duplica.

### 2. Decidir (P1)

1. **Dado** que soy del equipo, **entonces** veo en el panel las valoraciones denunciadas junto a las respuestas denunciadas, la
   más antigua primero y con las que pasan de 48 horas destacadas.
2. **Dada** una de ellas, **entonces** veo la valoración, su respuesta, las denuncias, si denuncia la persona valorada y los
   datos de la reserva que ayudan a decidir: fechas, si se pagó y si hubo disputa.
3. **Cuando** decido, **entonces** elijo mantener, ocultar el comentario o retirar la valoración, con un motivo escrito. Antes de
   confirmar una retirada veo cómo cambia la nota media.
4. **Dado** un error, **entonces** otro administrador puede deshacer la medida, con su motivo.

### 3. Saber qué ha pasado (P1)

1. **Dado** que se oculta mi comentario o se retira mi valoración, **entonces** recibo un correo con el motivo y cómo pedir que
   lo revise otra persona.
2. **Dado** que denuncié, **entonces** recibo la decisión con su motivo.
3. **Dada** una valoración con el comentario oculto, **entonces** en la ficha se ven las estrellas y la frase «El equipo ha ocultado
   este comentario porque incumple las normas».

### 4. Entender las valoraciones (P1)

1. **Dada** una ficha con valoraciones, **entonces** puedo abrir una explicación corta: solo valora quien tuvo una reserva pagada y
   terminada, cuándo se publican, cómo se calcula la nota y cuándo se oculta o se retira una.

## Reglas

- FR-001 Puede denunciar cualquiera que pueda ver la valoración, menos quien la escribió. Las que aún no se ven (doble ciego,
  009 FR-003) no se pueden denunciar ni dan pistas de que existen.
- FR-002 Motivos: ofensiva o amenazante; datos personales; publicidad o estafa; no habla de este cuidado; es falsa o se
  escribió bajo presión; otro. El detalle (hasta 1000 caracteres) es obligatorio en los tres últimos.
- FR-003 «No estoy de acuerdo con la nota» **no es un motivo**, y el equipo no puede retirar una valoración por eso.
- FR-004 Nada se oculta ni se retira solo, por muchas denuncias que haya.
- FR-005 **Ocultar el comentario** quita el texto de todas partes menos para quien lo escribió y el equipo. Las estrellas siguen
  viéndose y contando.
- FR-006 **Retirar la valoración** la quita entera, con su respuesta, de la ficha, la media y el orden de la búsqueda. Solo se puede
  elegir indicando una de estas causas: no corresponde a ese cuidado, se demuestra falsa o se escribió bajo presión.
- FR-007 La misma vara para todas: retirar una valoración buena falsa exige lo mismo que retirar una mala.
- FR-008 El equipo **no edita** comentarios: o se ven como se escribieron, o no se ven.
- FR-009 Una valoración retirada no se puede volver a escribir y no cambia el doble ciego de la otra parte.
- FR-010 Con el comentario oculto, su respuesta se sigue viendo; si también incumple, se decide aparte (016).
- FR-011 Como en la 016: motivo de al menos 20 caracteres, registro que no se edita ni se borra, no decide quien escribió o recibió
  la valoración, y deshacer la medida le toca a otro administrador.
- FR-012 Quien escribió la valoración nunca sabe quién la denunció. Si se mantiene, no se le avisa. Al denunciar sin cuenta se
  responde siempre lo mismo.
- FR-013 A la persona valorada se le avisa cuando una retirada cambia su nota, aunque no denunciara ella.
- FR-014 Datos personales: igual que la 016 FR-017. En los datos que descarga la persona valorada no sale un comentario oculto.
- FR-015 La explicación de la historia 4 se abre desde cualquier lista de valoraciones, sin iniciar sesión.

## Cómo se mide

- Toda denuncia se decide en **48 horas**.
- El **100 %** de las medidas tiene motivo, responsable y correo a quien escribió.
- Se vigila cuántas valoraciones retiradas eran de 1 o 2 estrellas y cuántas de 4 o 5. Si casi todas son malas, se revisa el
  criterio.

## Casos límite

- **Se retira la única valoración de un cuidador:** vuelve a «Sin valoraciones todavía».
- **Valoración sin comentario:** se puede denunciar, pero no hay nada que ocultar: se mantiene o se retira.
- **Denuncian a la vez la valoración y su respuesta:** son dos decisiones.
- **La reserva tiene una disputa abierta:** el equipo lo ve en la ficha; la denuncia no espera a la disputa ni la decide.
- **Quien escribió borra su cuenta:** la valoración y sus denuncias desaparecen, como hoy.

## Decisiones que necesito

1. **¿Qué pasa con la nota?** Recomiendo las dos medidas de la tabla: ocultar el comentario mantiene la nota; retirar la
   valoración la quita. La alternativa sencilla, quitarla siempre, premia a quien recibe un insulto en una crítica cierta.
2. **¿Se avisa en la ficha de que hay un comentario oculto?** Recomiendo que sí, con una frase neutra: explica por qué hay una nota
   sin texto y es más transparente. Una valoración retirada no deja rastro público.
3. **¿Puede quien escribió corregir el comentario oculto?** Recomiendo que no en esta versión: puede pedir una revisión por
   correo. Permitirlo obligaría a revisar cada texto nuevo.

## Fuera de alcance

- Cambiar cómo se calcula la nota o el orden de la búsqueda (009).
- Revisar comentarios de forma automática antes de publicarlos.
- **Denunciar el perfil de un cuidador** (su descripción o sus fotos). Hoy solo puede denunciar quien tiene una reserva con esa
  persona (011 FR-001), y los mismos artículos europeos pueden aplicarse a esos textos e imágenes. Conviene decidir antes de
  lanzar si va en otra spec.
