# Tareas 012

Quién: **yo** lo hago sin más; **tú** es de tu cuenta, tarjeta o firma; **ambos** pide algo tuyo y algo mío.

## Antes de empezar (decisiones y cuentas)

- [ ] T001 Elegir y comprar el dominio. **Tú.**
- [ ] T002 Crear cuentas de Hetzner y Scaleway (tarjeta; gasto mensual). **Tú.**
- [ ] T003 Elegir proveedor de correo saliente. **Ambos:** yo comparo, tú decides y creas la cuenta.
      Hace falta también un **buzón que alguien lea** en la dirección de envío (`MAIL_FROM`): quien recibe que su respuesta
      se ha ocultado pide la revisión contestando a ese correo (016, ampliación A).
      Hecho: la comparación y la recomendación (Scaleway) en `correo.md`. Falta que decidas y crees la cuenta.

## Infraestructura

- [ ] T004 Servidor, gestor (Coolify o Dokploy), HTTPS y DNS. **Ambos:** tú entregas el acceso, yo configuro.
- [ ] T005 Postgres gestionado en Scaleway con PostGIS, usuario propio de la API y conexión cifrada. **Ambos.**
      Ese usuario no es el dueño de las tablas ni superusuario: las migraciones (servicio `migrate`) usan la cuenta dueña y la API
      otra, con nombre fijo, solo con `SELECT`, `INSERT`, `UPDATE` y `DELETE`, y sin `UPDATE`, `DELETE` ni `TRUNCATE` en las tablas
      de solo inserción, las que llevan disparadores `*_no_change` (hoy `ledger_entry`, `dispute_decision`, `report_decision`,
      `appeal_decision`, `text_decision` y `suspension_lift`; la lista sale de las migraciones, no de memoria). Comprobado el 2026-12-18 con
      nuestra imagen: el dueño, aunque no sea superusuario, puede desactivar sus disparadores sin migración, y la otra cuenta no
      (revisión de seguridad de la 022, T008). Los permisos de las tablas nuevas, con `ALTER DEFAULT PRIVILEGES`; cada migración que
      cree una tabla de solo inserción le quita esos tres a la API. `compose.yaml` hace lo mismo, para que las pruebas lo cubran.
- [ ] T006 Almacenamiento de objetos para las fotos, con versiones activadas. **Ambos.**
      Con la regla que caduca las versiones antiguas a los 30 días (`docs/produccion.md`, spec 021).
- [ ] T007 Correo saliente: SPF, DKIM y DMARC del dominio, y un envío de prueba que no caiga en spam. **Ambos.**
- [ ] T008 Secretos de producción generados y guardados solo en el gestor; guía de rotación. **Yo.**
      Hecho: la guía (`docs/produccion.md`) y el guardián que impide arrancar la API en producción con secretos
      de ejemplo, direcciones locales o protecciones apagadas (`APP_ENV=production`). Falta generarlos y
      guardarlos cuando exista el gestor (T004).

## Despliegue

- [ ] T009 Publicar las imágenes desde CI en un registro y desplegar con aviso al gestor, con migraciones
      previas y vuelta atrás si la versión nueva no pasa la comprobación de salud. **Yo.**
      Hecho: `.github/workflows/release.yml` (a mano, no publica nada hasta que se lance; acciones fijadas por SHA)
      y `compose.production.yaml` (solo API y web, todo obligatorio, sin puertos publicados). La imagen de la web se
      construye para un entorno, porque Expo incrusta la dirección de la API (`EXPO_PUBLIC_API_URL`). Falta
      probarlo en el gestor real y la vuelta atrás.
- [ ] T010 Entorno de ensayo con el mismo despliegue. **Yo.** Se despliega con el mismo `compose.production.yaml`
      y otros valores; espera al servidor (T004).
- [ ] T011 `TRUST_PROXY=1`, límites activos y `PUBLIC_API_URL` / `PUBLIC_SITE_URL` de producción; prueba de que
      la IP del cliente es la real. **Yo.** Hecho: el guardián exige `TRUST_PROXY` y `docs/produccion.md` dice cómo
      comprobar la IP; la prueba real espera al proxy (T004).

## Datos y avisos

- [ ] T012 Copias automáticas de base de datos y fotos fuera del servidor, y **restauración probada** en
      ensayo, con el procedimiento escrito (incluida la regla de las cuentas borradas). **Yo.**
      Hecho: al borrar una cuenta la API anota su identificador en el almacén de objetos (no se revierte con la
      base de datos), `reapply-erasures` vuelve a borrar tras restaurar, el procedimiento (`docs/copias.md`) y un
      ensayo reproducible (`node scripts/restore-drill.mjs`). Falta programar las copias automáticas y el aviso
      de que falta una, que dependen del proveedor (T005, T006).
- [ ] T013 Comprobación externa de que responde, registro de errores y métricas, con avisos al canal que
      elijas. **Ambos:** tú eliges el canal, yo lo monto. La API ya responde a `/v1/health` comprobando la base de
      datos y la web a `/healthz`; falta el servicio que los mire desde fuera y el registro de errores.

## Cuentas externas que dependen del dominio

- [ ] T014 Google en producción: política de privacidad, dominio verificado y pantalla de consentimiento
      publicada; cliente de OAuth de producción con las direcciones reales. **Ambos.**
- [ ] T015 Enlaces universales (Android App Links y asociación de iOS) para que el enlace del correo abra la
      app ya con sesión sin depender del esquema propio (cierra lo que T019 de la 002 dejó preparado). **Yo,**
      con el dominio y los identificadores de las apps. Hecho: la web publica `assetlinks.json` y
      `apple-app-site-association` cuando se le dan las huellas de firma de Android y el identificador de la app
      de iOS (`ANDROID_SHA256_FINGERPRINTS`, `IOS_APP_ID`), y `app.config.js` añade los dominios asociados al
      construir con `SITE_HOST`. Falta el dominio, las huellas y el identificador, y probarlo en móviles reales:
      que el navegador abra la app al seguir la redirección del correo depende del sistema (T020 de la 002).
- [ ] T016 Tiendas: cuentas de Apple Developer y Google Play (de pago, **tú**), fichas, capturas, política de
      privacidad y envío a revisión. **Ambos.**
- [ ] T017 Stripe en modo real (008 T002/T003) y textos legales con asesor (002 T017). De la 016, además:
      los artículos 16 y 17 del reglamento de servicios digitales, los 6 meses de FR-017 y si el detalle de las denuncias
      también debe borrarse. De la 017: el texto «Cómo funcionan las valoraciones». De la 018, si se aprueba: si
      esos artículos alcanzan a la presentación y la foto. **Tú**, con mi ayuda para dejar el código listo.

## Antes de abrir al público

- [ ] T018 Ensayo completo en ensayo: registro, reserva con pago de prueba, disputa, borrado de cuenta,
      restauración de una copia y un fallo provocado que avise. **Yo.**
- [ ] T019 Revisión final de seguridad y de privacidad con la constitución en la mano. **Yo.**

## Lo que otras specs dejan para el lanzamiento (planes aprobados el 2026-12-19)

- [ ] T020 Teselas del mapa propias (005, FR-009b): PMTiles de Protomaps en nuestro almacén, servidas por nosotros, en lugar de
      OpenFreeMap, que no tiene SLA. **Yo**, cuando exista el almacén (T006).
- [ ] T021 Un segundo administrador (010 FR-011, 011 FR-011): sin él, la revisión de una disputa o de una suspensión no se puede
      decidir y, en una disputa, el dinero se queda retenido. **Tú** eliges a la persona; yo le doy el rol (`docs/instalacion.md`).
