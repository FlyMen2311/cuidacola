# Spec 022: Libro mayor del dinero

Estado: **aprobada el 2026-12-18** por el product owner, con las dos respuestas del final y las correcciones de la revisión
de coherencia. Plan y tareas aprobados el mismo día. **Enmienda del 2026-12-18** (FR-011, historia 2 aceptación 4), aprobada
por el product owner tras la revisión de seguridad (T008).
Depende de la 008 y la 008b (pagos retenidos con Stripe Connect), y la 010 (cancelaciones y disputas),
todas en uso. Corrige el incumplimiento del principio II de la constitución anotado en `HANDOFF.md`.

## Qué y para qué

La constitución dice: «Todo movimiento queda en un libro mayor de solo inserción: PostgreSQL rechaza cambiarlo o borrarlo».
Hoy no es así:

- **El pago se sobrescribe.** Cada reserva tiene una sola fila de pago que pasa de «pendiente» a «retenido» y de ahí a
  «entregado», «devuelto» o «devuelto en parte». Al cambiar, se pierde qué había antes, cuándo cambió y por qué.
- **Hay dinero que se mueve sin dejar rastro.** Si alguien paga dos veces (dos páginas de pago abiertas) o paga tarde una reserva
  cuyas fechas ya no están libres, la pasarela le devuelve el dinero, pero en nuestra base de datos no queda nada escrito.
- **Se puede borrar.** El pago cuelga de la reserva y se borraría con ella. Hoy ninguna reserva con dinero se borra (al borrar
  una cuenta se conserva sin la persona), pero nada en la base de datos lo impide.

Importa porque:

- **Confianza y disputas:** ante una reclamación («no me devolvisteis lo que tocaba») hay que poder contar, céntimo a céntimo,
  qué entró, qué salió, a quién, cuándo y por qué decisión.
- **Obligaciones legales y fiscales:** la comisión es un ingreso de Cuidacola y hay que poder justificarla años después.
- **Detectar errores:** si lo que dice nuestra base de datos y lo que hizo la pasarela no cuadran, tiene que notarse el mismo
  día, no cuando alguien se queje.

Nadie de fuera ve un cambio: lo que muestran la app y el panel del equipo sigue igual (ver la pregunta 1).

## Historias

### 1. Cada movimiento queda escrito (P1)

Como equipo, quiero que cada vez que el dinero de una reserva se mueve quede un asiento que diga qué se movió, cuánto, hacia
quién y por qué, para poder reconstruir la historia de cualquier pago.

**Aceptación:**

1. **Dado** que un dueño paga una reserva, **cuando** la pasarela confirma el cobro, **entonces** queda un asiento de dinero
   retenido por el total.
2. **Dado** dinero retenido, **cuando** termina el plazo de reclamar y se entrega al cuidador, **entonces** quedan un asiento de
   entrega al cuidador y otro de comisión, y suman el total retenido.
3. **Dada** una cancelación con devolución parcial, **entonces** quedan los asientos de la devolución al dueño, la entrega al
   cuidador y la comisión, y suman el total retenido.
4. **Dada** la decisión de una disputa (la primera o la de la revisión), **entonces** los asientos del reparto citan esa decisión.
5. **Dado** que alguien paga dos veces la misma reserva, o paga tarde y las fechas ya no están libres, **entonces** quedan un
   asiento del cobro y otro de su devolución, aunque la reserva no cambie.
6. **Dado** que la pasarela avisa dos veces del mismo cobro, o que el reparto se intenta dos veces, **entonces** cada movimiento
   está escrito una sola vez.

### 2. Lo escrito no se cambia (P1)

Como equipo, quiero que nadie pueda cambiar ni borrar un asiento, ni por un fallo del código ni a mano, para que el libro sea
una prueba y no una opinión.

**Aceptación:**

1. **Dado** un asiento, **cuando** cualquier proceso o persona con acceso a la base de datos intenta cambiarlo o borrarlo,
   **entonces** la base de datos lo rechaza. Quitar esa protección es cambiar el esquema, y eso solo entra por una migración
   revisada en una pull request.
2. **Dado** un asiento equivocado, **entonces** se corrige con otro asiento que lo compensa y cita al primero; el primero sigue
   ahí.
3. **Dado** que se borra la cuenta de una de las partes, **entonces** los asientos de sus reservas siguen ahí, sin datos
   personales.
4. **Dada** una reserva con un pago, **cuando** alguien intenta borrarla directamente en la base de datos, **entonces** la base de
   datos lo rechaza: el pago y sus asientos no se separan.

### 3. Lo que debe cuadrar cuadra (P2)

Como equipo, quiero saber el mismo día si el libro no cuadra con el estado de los pagos, para corregirlo antes de que lo note
nadie.

**Aceptación:**

1. **Dado** un pago cerrado (entregado, devuelto o repartido), **entonces** lo retenido es igual a lo entregado más la comisión
   más lo devuelto.
2. **Dado** que una vez al día algún pago no cuadra con sus asientos, **entonces** queda un aviso en el registro con la reserva
   y la diferencia en céntimos, sin datos personales.

## Reglas

- FR-001 Cada movimiento de dinero de una reserva queda como un **asiento**: reserva, tipo, importe en céntimos (entero y
  positivo), divisa, referencia de la pasarela, motivo (la regla o la decisión que lo causó) y fecha.
- FR-002 Tipos de asiento: **retenido** (cobro al dueño), **entregado** (al cuidador), **comisión** (de Cuidacola),
  **devuelto** (al dueño) y **corrección** (compensa a otro asiento que cita).
- FR-003 El asiento se escribe en la misma operación que el cambio del estado del pago: no puede quedar uno sin el otro.
- FR-004 Se escriben también los cobros que se devuelven sin cambiar la reserva: pagos duplicados y pagos tardíos con las
  fechas ya ocupadas.
- FR-005 Un mismo movimiento no se escribe dos veces, aunque la pasarela avise dos veces o el proceso se repita (principio II).
- FR-006 La base de datos rechaza cambiar o borrar asientos, también a quien entra a mano con la cuenta de la API. Borrar la
  reserva o la cuenta no se lleva los asientos.
- FR-007 Los asientos no guardan nombres, correos ni otros datos personales: solo la reserva, que al borrar una cuenta pasa a
  la cuenta anónima propia que ya usa la 002 («Cuenta eliminada»).
- FR-008 Al empezar, los pagos que ya existen reciben los asientos que corresponden a su estado actual, marcados como
  **apertura**. Lo que ven las personas no cambia.
- FR-009 Una vez al día se comprueba que cada pago cuadra con sus asientos (historia 3) y se avisa en el registro si no.
- FR-010 Un pago «pendiente» (el dueño está en la página de la pasarela) no es un movimiento: no se escribe hasta que la
  pasarela confirma el cobro.
- FR-011 La base de datos no deja borrar una reserva que tiene un pago. Hoy el pago se borraría con ella y dejaría sus asientos sin
  el pago que explican; ningún camino de la API lo hace (al borrar una cuenta esas reservas se conservan, 002), pero nada lo
  impedía.

## Cómo se mide

- Para cada camino del dinero (pagar, entregar, cancelar con cada política, disputa con cada decisión y con revisión, pago
  duplicado, pago tardío) hay un test que comprueba sus asientos y que suman lo retenido.
- Un test intenta cambiar y borrar un asiento con la cuenta de la API y la base de datos lo rechaza las dos veces.
- Tras la migración, en una copia de los datos de prueba, el 100 % de los pagos existentes cuadra con sus asientos de apertura
  y la comprobación diaria da cero avisos.
- Repetir dos veces el mismo aviso de la pasarela deja el mismo número de asientos que una vez.

## Casos límite

- **La pasarela mueve el dinero y la API se cae antes de escribir:** el estado del pago tampoco cambió, así que la próxima vuelta
  lo intenta otra vez; la pasarela no repite el movimiento (ya es idempotente) y entonces se escriben los asientos.
- **Una devolución más de un cobro que ya se cerró:** hoy ningún camino la hace, y el libro no deja escribir dos devoluciones del
  mismo cobro. Si algún día hace falta (por ejemplo, un gesto comercial), será otra spec con su propio tipo de movimiento.
- **Céntimos de redondeo:** la comisión se redondea al céntimo y el cuidador recibe el resto (008, FR-002), así que siempre suma.
- **Un pago cerrado con disputa abierta:** no puede pasar (el dinero en disputa no se mueve, 010); si pasara, la comprobación
  diaria no lo arregla, solo avisa.

## Decisiones del product owner (2026-12-18)

1. **¿Quién ve los movimientos?** Nadie nuevo. El libro es interno y el estado que ven el dueño, el cuidador y el equipo sigue
   como hoy. Descartadas: que el equipo vea los asientos en la ficha de una disputa, y que el dueño y el cuidador vean los
   movimientos de su reserva; cada una sería otra spec.
2. **¿Cuánto tiempo se guardan?** Siempre. No llevan datos personales y el Código de Comercio pide 6 años como mínimo, a
   confirmar con el asesor legal como el resto de plazos. Borrarlos más adelante pediría otra spec, porque el libro no deja
   borrar.

## Supuestos

- La divisa es siempre EUR (mercado inicial), pero cada asiento la lleva para no tener que cambiarlo después.
- Las comisiones que cobra Stripe a Cuidacola no son movimientos de una reserva: no entran aquí.
- El estado del pago que ve la app sigue saliendo de donde sale hoy; el libro no lo sustituye en esta spec.

## Fuera de alcance

- Facturas y recibos para el dueño o el cuidador.
- Contabilidad de Cuidacola (impuestos, exportar a un programa de contabilidad).
- Comparar el libro con los informes de Stripe: eso cabe cuando haya claves reales (008b).
- Cambiar las reglas de cuánto se devuelve o se entrega: siguen las de la 008 y la 010.
