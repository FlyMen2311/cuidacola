# Tareas 012

Quién: **yo** lo hago sin más; **tú** es de tu cuenta, tarjeta o firma; **ambos** pide algo tuyo y algo mío.

## Antes de empezar (decisiones y cuentas)

- [ ] T001 Elegir y comprar el dominio. **Tú.**
- [ ] T002 Crear cuentas de Hetzner y Scaleway (tarjeta; gasto mensual). **Tú.**
- [ ] T003 Elegir proveedor de correo saliente. **Ambos:** yo comparo, tú decides y creas la cuenta.

## Infraestructura

- [ ] T004 Servidor, gestor (Coolify o Dokploy), HTTPS y DNS. **Ambos:** tú entregas el acceso, yo configuro.
- [ ] T005 Postgres gestionado en Scaleway con PostGIS, usuario propio de la API y conexión cifrada. **Ambos.**
- [ ] T006 Almacenamiento de objetos para las fotos, con versiones activadas. **Ambos.**
- [ ] T007 Correo saliente: SPF, DKIM y DMARC del dominio, y un envío de prueba que no caiga en spam. **Ambos.**
- [ ] T008 Secretos de producción generados y guardados solo en el gestor; guía de rotación. **Yo.**

## Despliegue

- [ ] T009 Publicar las imágenes desde CI en un registro y desplegar con aviso al gestor, con migraciones
      previas y vuelta atrás si la versión nueva no pasa la comprobación de salud. **Yo.**
- [ ] T010 Entorno de ensayo con el mismo despliegue. **Yo.**
- [ ] T011 `TRUST_PROXY=1`, límites activos y `PUBLIC_API_URL` / `PUBLIC_SITE_URL` de producción; prueba de que
      la IP del cliente es la real. **Yo.**

## Datos y avisos

- [ ] T012 Copias automáticas de base de datos y fotos fuera del servidor, y **restauración probada** en
      ensayo, con el procedimiento escrito (incluida la regla de las cuentas borradas). **Yo.**
- [ ] T013 Comprobación externa de que responde, registro de errores y métricas, con avisos al canal que
      elijas. **Ambos:** tú eliges el canal, yo lo monto.

## Cuentas externas que dependen del dominio

- [ ] T014 Google en producción: política de privacidad, dominio verificado y pantalla de consentimiento
      publicada; cliente de OAuth de producción con las direcciones reales. **Ambos.**
- [ ] T015 Enlaces universales (Android App Links y asociación de iOS) para que el enlace del correo abra la
      app ya con sesión sin depender del esquema propio (cierra lo que T019 de la 002 dejó preparado). **Yo,**
      con el dominio y los identificadores de las apps.
- [ ] T016 Tiendas: cuentas de Apple Developer y Google Play (de pago, **tú**), fichas, capturas, política de
      privacidad y envío a revisión. **Ambos.**
- [ ] T017 Stripe en modo real (008 T002/T003) y textos legales con asesor (002 T017). **Tú**, con mi ayuda
      para dejar el código listo.

## Antes de abrir al público

- [ ] T018 Ensayo completo en ensayo: registro, reserva con pago de prueba, disputa, borrado de cuenta,
      restauración de una copia y un fallo provocado que avise. **Yo.**
- [ ] T019 Revisión final de seguridad y de privacidad con la constitución en la mano. **Yo.**
