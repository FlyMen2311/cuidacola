# Pagos con Stripe

Spec 008b. Cuidacola cobra al dueño y paga al cuidador con Stripe Connect. **De momento solo en el _sandbox_ de Stripe** (dinero
de mentira): la API rechaza una clave real (`sk_live_…`) hasta la spec 012.

## Cómo funciona

1. El dueño pulsa **Pagar**: la API crea una sesión de **Stripe Checkout** y la app lo lleva a la página de pago de Stripe.
   Nosotros nunca vemos la tarjeta.
2. Stripe cobra **a la cuenta de la plataforma** y avisa a `POST /v1/webhooks/stripe` con un mensaje firmado. Solo entonces el
   pago pasa de «en curso» a «retenido». Lo que diga la pantalla al volver no cuenta.
   **Plazo para pagar:** el dueño tiene 24 horas desde que el cuidador acepta (y nunca más allá del inicio de la estancia). Hasta que
   paga figura «Pendiente de pago»; pasado el plazo, «Caducada», y las fechas del cuidador quedan libres. Solo una reserva pagada
   figura «Confirmada» y puede terminar, recibir valoraciones o entregarse. Un pago que llega tarde se acepta si las fechas siguen
   libres y, si no, se devuelve entero.
3. Dos días después de terminar el cuidado (para dar tiempo a reclamar) la API **transfiere** al cuidador su parte, menos el
   15 % de comisión. Si se cancela antes, se hace un **reembolso** según la política de cancelación; las disputas reparten el
   dinero como decida la administración.
4. El cuidador cobra en una **cuenta conectada** de Stripe (API de cuentas v2, configuración _recipient_, panel Express, pago
   semanal al banco). La crea él una sola vez, en las páginas de Stripe, desde **Cuenta → Cobros**. Sin cobros activos no puede
   aceptar reservas con pago (`PAYOUTS_REQUIRED`). Si más tarde Stripe dice que su cuenta ya no puede recibir transferencias, el
   dinero queda retenido y se entrega cuando lo vuelva a poder; se le avisa en la reserva.

Cada llamada a Stripe mira antes lo que ya hizo para esa reserva (transferencias y reembolsos previos), de modo que repetirla tras
un fallo nunca paga ni devuelve dos veces, ni siquiera cuando Stripe ya olvidó sus claves de idempotencia (a las 24 h).

## Desarrollo en tu máquina

1. Un _sandbox_ de Stripe con **Connect** activado y la clave secreta de pruebas (`sk_test_…`).
2. En `.env`: `STRIPE_SECRET_KEY=`. Con la clave puesta los pagos son de Stripe; sin ella, simulados. El `.env` no se sube al
   repositorio.
3. La herramienta de Stripe, vinculada **solo al sandbox**: `stripe login` y, en la pantalla de permisos, elige el sandbox y no la
   cuenta real.
4. El _webhook_ local: `stripe listen --events checkout.session.completed,checkout.session.expired,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed --forward-to localhost:3000/v1/webhooks/stripe`.
   Su secreto (`whsec_…`) sale con `stripe listen --print-secret`; ponlo en `STRIPE_WEBHOOK_SECRET` al arrancar la API (el de la
   herramienta es distinto del de un _webhook_ creado en el panel).
5. Arranca: `docker compose up -d --wait`.
6. Tarjeta de pruebas: `4242 4242 4242 4242`, cualquier fecha futura, `123` de CVC. Más en la documentación de Stripe («Testing»).

Sin `STRIPE_SECRET_KEY` no hace falta nada de esto y no se mueve dinero: así corren las pruebas y la CI. Con la clave puesta en tu
`.env`, la pila local usa Stripe de verdad (sandbox) también para los recorridos del navegador.

## Producción (pendiente, spec 012)

Hoy la API **no** acepta claves reales. Para pasar a dinero real hará falta, además de la cuenta de Stripe verificada y la revisión
legal (002 T017) sobre retener dinero de terceros: aceptar `sk_live_…`, exigir Stripe en producción (el guardián de configuración
aún no lo pide) y crear el _webhook_ en el panel de Stripe (**Developers → Webhooks → Add endpoint**) hacia
`https://<la API>/v1/webhooks/stripe` con los eventos `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
`checkout.session.async_payment_failed` y `checkout.session.expired`, copiando su secreto de firma a `STRIPE_WEBHOOK_SECRET`. Lo
ideal es una clave restringida con solo los permisos que usamos.

## Si algo falla

- **El _webhook_ no llega o la API está caída.** Stripe reintenta durante varios días. Mientras, el pago sigue «en curso» y el
  dueño puede volver a abrir la misma página; al llegar el aviso, todo se pone al día. Un aviso repetido no cambia nada.
- **Se pagó dos veces** (dos páginas abiertas): lo que llegó en segundo lugar se devuelve entero.
- **Al cuidador se le desactiva la cuenta.** El dinero sigue retenido y se vuelve a intentar cada 5 minutos; en cuanto Stripe diga
  que su cuenta puede recibir transferencias, se entrega.
- **Clave filtrada.** Revócala en el panel de Stripe y pon la nueva en la API; no hay datos de tarjeta nuestros que proteger.

## Límites conocidos

- No hay conciliación automática: si un aviso se perdiera del todo, un pago en curso no se confirmaría solo.
- Al borrar la cuenta de un cuidador se cierra su cuenta conectada en Stripe; si Stripe se niega (por ejemplo, saldo pendiente de
  pagar al banco), no se borra nada y se puede reintentar.
- Las facturas y el IVA de la comisión quedan fuera (spec 008).
