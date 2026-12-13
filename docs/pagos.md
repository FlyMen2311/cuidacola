# Pagos con Stripe

Spec 008, parte 2. Cuidacola cobra al dueño y paga al cuidador con Stripe Connect. En desarrollo se usa un _sandbox_
de Stripe (dinero de mentira); en producción, la cuenta real.

## Cómo funciona

1. El dueño pulsa **Pagar**: la API crea una sesión de **Stripe Checkout** y la app lo lleva a la página de pago de Stripe.
   Nosotros nunca vemos la tarjeta.
2. Stripe cobra **a la cuenta de la plataforma** y avisa a `POST /v1/webhooks/stripe` con un mensaje firmado. Solo entonces
   el pago pasa de «en curso» a «retenido». Lo que diga la pantalla al volver no cuenta.
3. Dos días después de terminar el cuidado (para dar tiempo a reclamar) la API **transfiere** al cuidador su parte, menos el
   15 % de comisión. Si se cancela antes, se hace un **reembolso** según la política de cancelación.
4. El cuidador cobra en una **cuenta conectada** de Stripe (API de cuentas v2, configuración _recipient_, panel Express). La
   crea él una sola vez, en las páginas de Stripe, desde **Cuenta → Cobros**. Si el dueño paga antes de que el cuidador la
   tenga lista, el dinero queda retenido y se entrega cuando la termine; se le avisa en la reserva.

Cada llamada a Stripe mira antes lo que ya hizo para esa reserva (transferencias y reembolsos previos), de modo que repetirla tras un
fallo nunca paga ni devuelve dos veces, ni siquiera cuando Stripe ya olvidó sus claves de idempotencia (a las 24 h).

## Desarrollo en tu máquina

1. Un _sandbox_ de Stripe con **Connect** activado y la clave secreta de pruebas (`sk_test_…`).
2. En `.env`: `PAYMENTS=stripe` y `STRIPE_SECRET_KEY=`. El `.env` no se sube al repositorio.
3. La herramienta de Stripe, vinculada **solo al sandbox**: `stripe login` y, en la pantalla de permisos, elige el sandbox y no la
   cuenta real.
4. El _webhook_ local: `stripe listen --forward-to localhost:3000/v1/webhooks/stripe`. Su secreto (`whsec_…`) sale con
   `stripe listen --print-secret`; ponlo en `STRIPE_WEBHOOK_SECRET` al arrancar la API (el de la herramienta es distinto del de un
   _webhook_ del panel).
5. Arranca: `PAYMENTS=stripe docker compose up -d --wait`.
6. Tarjeta de pruebas: `4242 4242 4242 4242`, cualquier fecha futura, `123` de CVC. Más en la documentación de Stripe («Testing»).

Con `PAYMENTS=simulated` (el valor por defecto) no hace falta nada de esto y no se mueve dinero: así corren las pruebas.

## Producción

1. Panel de Stripe → **Developers → Webhooks → Add endpoint**: `https://<la API>/v1/webhooks/stripe`, con estos eventos:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` y
   `checkout.session.expired`. Copia el secreto de firma a `STRIPE_WEBHOOK_SECRET`.
2. `STRIPE_SECRET_KEY` con la clave **real** (`sk_live_…`) o, mejor, una **clave restringida** con solo los permisos que usamos
   (Checkout Sessions, PaymentIntents, Refunds, Transfers, Accounts v2 y Account Links).
3. `PAYMENTS=stripe`: la API de producción se niega a arrancar con la pasarela simulada o sin las dos claves.
4. Antes de dinero real: cuenta de Stripe verificada, la revisión legal (002 T017) sobre retener dinero de terceros y probar un
   pago real pequeño con reembolso.

## Si algo falla

- **El _webhook_ no llega o la API está caída.** Stripe reintenta durante varios días. Mientras, el pago sigue «en curso» y el dueño
  puede volver a abrir la misma página; al llegar el aviso, todo se pone al día. Un aviso repetido no cambia nada.
- **Se pagó dos veces** (dos páginas abiertas): lo que llegó en segundo lugar se devuelve entero.
- **El cuidador no ha terminado su alta.** El dinero sigue retenido y se vuelve a intentar cada 5 minutos; en cuanto Stripe diga
  que su cuenta puede recibir transferencias, se entrega.
- **Clave filtrada.** Revócala en el panel de Stripe y pon la nueva en la API; no hay datos de tarjeta nuestros que proteger.

## Límites conocidos

- No hay conciliación automática: si un aviso se perdiera del todo, un pago en curso no se confirmaría solo.
- Al borrar su cuenta, la cuenta conectada del cuidador en Stripe no se cierra sola.
- Las facturas y el IVA de la comisión quedan fuera (spec 008).
