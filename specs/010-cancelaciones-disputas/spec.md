# Spec 010: Cancelaciones y disputas

Estado: aprobada el 2026-12-12 tal como está (tramos 7 y 2 días con 100, 50 y 0 %; penalización al cuidador por tercera cancelación en 90 días; revisión por otra persona del equipo). Depende de la 008 (pagos): hace falta que esté fusionada,
porque aquí aparecen las devoluciones parciales, que la 008 deja fuera. La 011 aporta las denuncias; esta
spec aporta el panel donde se resuelven.

## Qué y para qué

Hoy cancelar es gratis hasta el día de inicio, y la 008 devuelve todo. Eso es injusto para el cuidador
que ha reservado esos días y no admite ningún conflicto. Esta spec pone **reglas claras de cancelación**
que se ven antes de reservar, una **vía para reclamar** cuando algo sale mal tras el cuidado, y un
**panel** donde una persona del equipo decide con las pruebas delante.

Promesa frente a la competencia (docs/competencia.md): la penalización por cancelar tarde es clara y
conocida de antemano, el cuidador que cancela no sale gratis, y toda reclamación recibe motivo y recurso.

## Historias

### 1. Saber qué pasa si cancelo, antes de reservar (P1)

1. **Dado** que miro una ficha o el resumen de una reserva, **entonces** veo la política en una frase y
   el desglose por plazos («Hasta 7 días antes: devolución completa…»).
2. **Dada** una reserva aceptada, **cuando** voy a cancelarla, **entonces** veo cuánto se devuelve **antes
   de confirmar**, con la fecha límite del siguiente tramo.

### 2. Cancelar el dueño (P1)

1. **Dado** dinero retenido, **cuando** el dueño cancela, **entonces** se le devuelve la parte que marca
   la política y el resto va al cuidador, menos la comisión.
2. **Dado** que no había pagado aún, **entonces** cancela sin coste.

### 3. Cancelar el cuidador (P1)

1. **Dado** dinero retenido, **cuando** el cuidador cancela, **entonces** el dueño recupera **todo**,
   siempre, sin importar la fecha.
2. **Dado** que el cuidador cancela, **entonces** queda contado en su historial y el dueño recibe aviso
   con un enlace para buscar otro cuidador con el mismo servicio y tipo de mascota
   (la búsqueda aún no filtra por fechas).

### 4. Reclamar tras el cuidado (P1)

1. **Dada** una reserva terminada y pagada, **cuando** el dueño o el cuidador abre una disputa dentro del
   plazo de reclamación, **entonces** la entrega del dinero se detiene hasta que se resuelva.
2. **Dada** una disputa abierta, **cuando** la otra parte responde con su versión, **entonces** ambas
   versiones y sus pruebas quedan juntas.
3. **Dada** una disputa resuelta, **entonces** ambas partes reciben el motivo de la decisión y pueden
   pedir una revisión una sola vez.

### 5. Resolver (P1)

1. **Dada** una disputa abierta, **cuando** una persona del equipo la abre en el panel, **entonces** ve
   la reserva, el chat, los pagos, las denuncias de la 011 y las dos versiones.
2. **Dada** esa vista, **cuando** decide, **entonces** elige entre: entregar todo al cuidador, devolver
   todo al dueño, o repartir un importe concreto, y escribe el motivo.

## Reglas

- FR-001 **Política del dueño** (sobre el inicio de la reserva, en hora de Madrid):
  7 días o más antes: devolución del 100 %. De 2 a 7 días: 50 %. Menos de 2 días o ya empezada: 0 %.
  Los tramos son constantes del dominio, no datos sueltos: cambiarlos es una decisión de producto.
- FR-002 La parte que no se devuelve va al cuidador **menos la comisión del 15 %** (la 008 ya la define).
- FR-003 **El cuidador que cancela devuelve el 100 %** y el sistema lo cuenta. A partir de la tercera
  cancelación en 90 días, el cuidador deja de salir en los primeros puestos de la búsqueda hasta que
  pasen otros 90 días sin cancelar. Esa tasa se muestra en su ficha como «Cancelaciones: n de m
  reservas», no como un castigo oculto.
- FR-004 El importe a devolver se **calcula en el servidor** con la hora de la cancelación y se guarda
  junto a la cancelación; la pantalla solo lo muestra. Lo que el dueño vio al confirmar es lo que se
  devuelve, aunque pase la medianoche entre el clic y la respuesta.
- FR-005 Devolución y entrega son idempotentes (constitución): repetir una cancelación o un webhook no
  mueve dinero dos veces.
- FR-006 **Plazo de reclamación**: desde que termina la reserva hasta que se entrega el dinero (48 h
  después, según docs/arquitectura.md). Abrir una disputa congela la entrega. No se puede abrir después.
- FR-007 Motivos de disputa: `no_show` (no se presentó), `not_as_described` (distinto de lo acordado),
  `animal_harm` (daño o riesgo al animal), `property_damage`, `other`. Texto de hasta 2000 caracteres
  y hasta 5 fotos (se guardan como las demás, con enlace que caduca).
- FR-008 Una disputa por reserva. La otra parte tiene **48 h** para responder; si no responde, se
  resuelve con lo que hay y se le avisa.
- FR-009 **Objetivo de servicio**: primera respuesta del equipo en menos de 2 h en horario de atención y
  decisión en menos de 5 días. Sin cumplirlo, el dinero sigue retenido, no se entrega por defecto.
- FR-010 Toda decisión lleva **motivo escrito** y queda en un registro que no se puede editar ni borrar
  (quién, cuándo, qué, importe). Las partes lo reciben por correo y en la reserva.
- FR-011 Una **revisión** por disputa, pedida por quien pierde dentro de 7 días, la atiende **otra
  persona** del equipo. Lo que decida es definitivo dentro de la plataforma.
- FR-012 **Panel de administración**: solo personas con rol `admin` (sin pantalla de alta; se da en
  base de datos). Cada acción exige además la sesión reciente. Lista de disputas por antigüedad con el
  tiempo restante de cada plazo, y filtros por estado. Solo web, en escritorio: no se hace en móvil.
- FR-013 Los datos de las partes en el panel se limitan a lo necesario: nombre, ciudad y el historial de
  esa reserva. No se muestran correo, teléfono ni código postal.
- FR-014 Quien borra su cuenta con una disputa abierta no la cierra: el dinero sigue retenido hasta que
  se resuelve y los datos de esa reserva se conservan hasta entonces (y se anota en la política de
  privacidad).
- FR-015 Mientras la pasarela de la 008 sea simulada, todo funciona igual y la app lo indica.

## Criterio de calidad

Mismo que la 005: estados de carga, vacío y error en cada pantalla; objetivos táctiles de 48 dp;
contraste AA; recorridos de navegador en móvil y escritorio; sin nada que haga pensar que el sistema
cobra por sorpresa. El dueño nunca debe ver un importe distinto al de la confirmación.

## Decisiones que necesitan tu visto bueno

1. **Los tramos 7 días / 2 días y 100 / 50 / 0 %.** Son un punto medio entre «flexible» y «estricta».
   Es una decisión de negocio: cuanto más estricta, más protegido el cuidador y más fricción para el dueño.
2. **La penalización al cuidador** (tercera cancelación en 90 días baja en el ranking, y se muestra el
   dato). Alternativas: multa en dinero (necesita cobrarla al cuidador, más complejo) o solo mostrar el dato.
3. **Quién resuelve.** Mi propuesta es una persona del equipo con rol `admin`. Hace falta que haya al
   menos dos para que la revisión la lleve otra. Hoy eres tú: ¿hay alguien más o la revisión la haces
   tú mismo en el MVP?

## Fuera de alcance

Seguro y cobertura veterinaria (coste de negocio, antes del lanzamiento, spec 012); arbitraje externo o
mediación por teléfono; devoluciones a una tarjeta distinta; multas en dinero al cuidador; verificación
de identidad y moderación de denuncias (011); notificaciones push (007, bloqueada por cuentas externas).

## Dependencias

- **008** fusionada (devolución parcial y entrega con importe distinto del total).
- **011** parte 2 (rol `admin` y panel de moderación) si se hace antes: la 010 reutilizaría el panel.
  Si se hace primero la 010, el rol y el esqueleto del panel nacen aquí.
