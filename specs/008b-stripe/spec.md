# Spec 008b: Pagos con Stripe (sandbox)

Estado: aprobada el 2026-12-11. La historia 4 y las reglas FR-010 a FR-012, añadidas después, se
aprobaron el 2026-12-13 al ordenar el product owner seguir con las tareas T004 a T008 tal como estaban. Continúa la 008, que dejó el pago con pasarela simulada y sacó
de su alcance «Stripe real y alta del cuidador». Esta spec lo recoge, **solo en el sandbox de
Stripe**: se usan tarjetas de prueba y no se mueve dinero real. Pasar a dinero real queda para la 012.

## Qué y para qué

Que el dueño pague con tarjeta, que el dinero quede retenido en Stripe hasta que termina el cuidado
y que entonces llegue al cuidador menos la comisión, sin que la app guarde datos de tarjetas ni
bancarios. Hoy el pago es simulado y nadie introduce tarjeta ni cobra de verdad.

## Decisión de diseño

La tarjeta se introduce en la **página de pago alojada por Stripe (Checkout)** y el alta del cuidador
en la **página de alta de Stripe**. Ambas se abren con el mismo mecanismo en web y móvil (la app ya
usa `expo-web-browser` y el esquema `cuidacola`) y devuelven a la app al terminar. Así hay un solo
código para todas las plataformas, Stripe se ocupa de 3D Secure, Apple Pay y Google Pay, y la app
no maneja datos de tarjeta. A cambio, esa pantalla no sigue nuestro diseño; se puede sustituir más
adelante sin tocar el resto.

## Historias

### 1. El cuidador da de alta su cobro (P1)

1. **Dado** un cuidador con perfil, **cuando** pulsa «Configurar cobros», **entonces** pasa a la
   página de alta de Stripe (identidad y cuenta bancaria) y vuelve a la app al terminar.
2. **Dado** que Stripe aún no ha verificado todo, **entonces** la app muestra «Cobros pendientes»
   y qué falta; cuando Stripe lo confirma, pasa a «Cobros activos».
3. **Dado** un cuidador sin cobros activos, **cuando** intenta aceptar una reserva, **entonces** no
   puede y ve por qué y cómo activarlos.

### 2. El dueño paga con tarjeta (P1)

1. **Dada** una reserva aceptada cuyo cuidador tiene cobros activos, **cuando** el dueño pulsa pagar,
   **entonces** pasa a la página de pago de Stripe y, al volver, la reserva queda pagada y retenida,
   y ambos lo ven.
2. **Dado** que la tarjeta se rechaza o el dueño cierra la página, **entonces** la reserva sigue sin
   pagar, ve el motivo en un mensaje claro y puede reintentarlo.
3. **Dado** que ya está pagada o que hay un pago en curso, **entonces** no se puede pagar otra vez,
   ni pulsando dos veces ni si Stripe repite un aviso: se reutiliza el mismo pago.
4. **Dada** una página de pago abandonada, **entonces** caduca a los 30 minutos (el mínimo de Stripe) sin
   cobrar nada y el dueño puede empezar otra. Antes decía 24 h; corregido el 2026-12-19 para decir lo que hace el código.
5. **Dado** que la reserva se cancela mientras el dueño paga, **cuando** el cobro llega después,
   **entonces** se devuelve entero al dueño sin intervención de nadie.

### 3. Entrega y devolución (P1)

1. **Dado** dinero retenido, **cuando** pasan 48 horas desde que termina la reserva, **entonces**
   Stripe transfiere al cuidador el total menos el 15 % de comisión, y ambos lo ven como «entregado».
2. **Dado** dinero retenido, **cuando** alguien cancela antes del inicio, **entonces** se devuelve
   entero al dueño en su tarjeta.

### 4. Plazo para pagar (P1)

1. **Dada** una reserva aceptada sin pagar, **entonces** ambos la ven como «Pendiente de pago», con la
   hora límite. Solo está «Confirmada» cuando el dinero está retenido.
2. **Cuando** el cuidador acepta, el dueño recibe un correo con un enlace directo para pagar y un
   recordatorio a mitad de plazo.
3. **Dado** que se pasa el plazo sin pagar, **entonces** la reserva caduca, las fechas del cuidador
   quedan libres y ambos reciben un aviso.
4. **Dada** una reserva pendiente de pago, **entonces** el cuidador ve «No empieces el cuidado hasta
   que figure Confirmada», en la reserva y en el chat.
5. **Dado** que el pago se completa justo después de vencer el plazo, **entonces** se acepta si las
   fechas siguen libres y, si no, se devuelve entero al dueño.

## Reglas

- FR-001 Las reglas de la 008 siguen valiendo (quién paga, comisión del 15 % redondeada al céntimo,
  importe fijo al pagar, entrega y devolución una sola vez). Cambia quién mueve el dinero y que la
  entrega se aplaza 48 h (antes era inmediata; así lo dice `docs/arquitectura.md` y deja margen a la 011).
- FR-002 La app y la API nunca ven ni guardan números de tarjeta, IBAN ni documentos de identidad.
  Solo guardan identificadores de Stripe (cuenta del cuidador, sesión de pago, cobro).
- FR-003 El pago pasa por estados: pendiente, retenido, entregado, devuelto y, desde la 010, devuelto en parte.
  Una tarjeta rechazada deja el pago pendiente; si no se reintenta, caduca y se borra. Se da por
  retenido cuando Stripe lo confirma, de dos formas que no se duplican: al volver el dueño a la app,
  la API consulta la sesión directamente a Stripe, y además llega un webhook firmado. Si la firma no
  es válida, se ignora. Cada evento se procesa una sola vez: los cambios del pago son condicionales y el
  libro mayor (022) no admite dos asientos iguales. Los eventos no se guardan; su historial está en el panel
  de Stripe. Corregido el 2026-12-19 para decir lo que hace el código.
- FR-004 La entrega y la devolución son idempotentes: repetir el proceso no paga ni devuelve dos veces.
- FR-005 Un cuidador sin cobros activos no puede aceptar reservas (con la pasarela simulada no se
  exige). Si la cuenta se desactiva después, los pagos ya retenidos no cambian.
- FR-006 No se puede borrar una cuenta (002) con dinero retenido. Al borrar la de un cuidador, se
  cierra su cuenta de Stripe. Los datos de pagos se conservan lo que exija la ley (T004 de la 008).
- FR-007 Con claves de prueba la API sigue indicando que no hay dinero real y la app lo avisa. Sin
  claves se usa la pasarela simulada de la 008. Con claves reales dejará de avisar.
- FR-008 Los textos de error de Stripe no se muestran tal cual: la app los traduce a mensajes claros.
- FR-009 Plazos de retención de Stripe en España (se citaban 90 días para cuentas conectadas) y de
  devolución y contracargos: **por confirmar con Stripe**; no se codifican como regla hasta entonces.

- FR-010 El plazo es de 24 h desde que se acepta, o hasta el día de inicio si es antes. Se guarda la
  fecha de aceptación. Las sesiones de pago de Stripe duran entre 30 min y 24 h; si queda menos, vale
  el punto 5 de la historia 4.
- FR-011 «Completada» exige que la reserva se pagara. Una reserva aceptada que termina sin pago pasa
  a «caducada». De «completada» dependen las valoraciones (009), el chat posterior (007) y la
  entrega, así que solo hay reseñas y entrega para reservas pagadas. Vale también con la pasarela
  simulada, para que las pruebas midan lo mismo que el sandbox.
- FR-012 Las fechas de una reserva pendiente de pago cuentan para la capacidad del cuidador (006,
  FR-006) mientras no caduque. El chat muestra un aviso fijo: pagar fuera de la app deja sin
  reseñas, sin reportes y sin devolución. No se prometen coberturas que no existen.

## Fuera de alcance

Precios u ofertas negociados en el chat (el precio es el del perfil), cobrar al pedir, tarjetas
guardadas y cobro automático al aceptar (posible evolución, como hace Rover), detectar teléfonos en
el chat, mensajes antes de pedir la reserva. Dinero real y cuenta live de Stripe (012), facturas, devoluciones parciales, disputas y contracargos
(010), DAC7 y asesoría fiscal, métodos de pago distintos de tarjeta, guardar tarjetas, formulario de
tarjeta propio dentro de la app.

## Criterios de éxito

- Un dueño paga con la tarjeta de prueba `4242 4242 4242 4242` y la reserva queda retenida.
- Con la tarjeta de prueba de fallo, la reserva no queda pagada y el dueño ve el motivo.
- Aunque el webhook no llegue, al volver a la app la reserva aparece pagada.
- 48 h después de terminar la reserva, el sandbox muestra la transferencia al cuidador y el 15 %
  retenido por la plataforma.
- Repetir un aviso o pulsar dos veces pagar no duplica ningún movimiento.
- Las pruebas automáticas no llaman a Stripe real (usan un Stripe falso); hay además un recorrido
  manual contra el sandbox.

## Cuestiones abiertas

1. FR-009: confirmar plazos con Stripe antes de lanzar.
2. Comisiones de Stripe (cifras de `stripe.com/es/pricing` y `stripe.com/es/connect/pricing`, leídas el
   2026-12-11): tarjeta estándar del EEE 1,5 % + 0,25 €; Bizum 1,5 % + 0,25 €; SEPA 0,35 € fijos. Con
   «tú gestionas las tarifas», Connect añade 2 € por cuenta activa al mes (activa = recibe una
   transferencia a su banco ese mes) y 0,25 % + 0,10 € por transferencia al banco. Las comisiones del
   cobro **no se devuelven al reembolsar**, así que cada cancelación cuesta dinero a la plataforma.
   Pendiente de confirmar con Stripe: si «Stripe gestiona las tarifas» se puede usar con cuentas
   Express y cobros y transferencias separados (así las cuotas de Connect las pagarían las cuentas
   conectadas) y si Bizum funciona con ese esquema. Medidas posibles en la 010 y la 012.
3. Los webhooks necesitan URL pública. En local se usará la CLI de Stripe; para el sandbox alojado
   se decide en la 012.
