# Spec 012: Lanzamiento

Estado: **aprobada el 2026-12-13** por el product owner. Las tareas que piden dominio o cuentas esperan a T001–T003.

## Qué y para qué

Poner Cuidacola en internet para personas reales: una dirección propia con HTTPS, datos en la UE, copias
de seguridad que se sepa restaurar, avisos cuando algo falle, y las apps en las tiendas. Hoy todo corre
en local con `compose.yaml`; esta spec lo lleva a producción sin cambiar el producto.

## Decisiones ya tomadas

- **Hosting (2026-12-12):** web y API en un servidor de Hetzner con nuestro compose, gestionado con
  Coolify o Dokploy; Postgres gestionado en Scaleway (París o Ámsterdam, PostGIS incluido). Razón: lo
  más barato que deja el dinero de los pagos y los datos personales con copias automáticas que no dependen
  de nuestro servidor, y datos en la UE (constitución, RGPD).
- **`TRUST_PROXY=1`:** un único proxy delante de la API.
- **Google:** la pantalla de consentimiento está en modo prueba con un usuario; para abrirla hace falta
  la URL de la política de privacidad y un dominio verificado (guía en `specs/002-identidad/google.md`).

## Lo que sigue abierto

- **Dominio.** Sin elegir. `cuidacola.com` figuraba como no registrado el 2026-12-12 (comprobación
  parcial; otras terminaciones sin verificar). Lo compra el product owner.
- **Almacenamiento de fotos.** Hoy Garage en local. Propuesta: almacenamiento de objetos de Scaleway,
  en la misma cuenta y región que la base de datos. Por confirmar al elegir proveedor de copias.
- **Correo saliente.** Hace falta un proveedor con envío desde el dominio propio (SPF, DKIM y DMARC) para
  que los correos de verificación y de sanciones no caigan en spam. Sin elegir.
- **Servidor concreto.** El modelo más barato de Hetzner subió de precio el 2026-06-15 y puede no estar
  disponible; se elige al contratar.
- **Textos legales y plazo de conservación** de los datos fiscales (002 T017): los fija un asesor legal.

## Historias

### 1. Entrar a Cuidacola por su dirección (P1)

1. **Dado** que escribo la dirección de Cuidacola, **entonces** carga la web por HTTPS con certificado
   válido y las fichas públicas de cuidadores se sirven con su contenido en la primera respuesta.
2. **Dado** que abro la app instalada, **entonces** habla con la API de producción, no con la local.

### 2. No perder datos (P1)

1. **Dado** que se pierde el servidor o se corrompe la base de datos, **entonces** se puede volver a un
   punto reciente sin perder reservas, pagos ni cuentas, con un procedimiento escrito y probado.
2. **Dado** que se borra una cuenta (RGPD), **entonces** sus datos tampoco reaparecen al restaurar una
   copia antigua: al borrarla se anota su identificador fuera de la base de datos y, tras restaurar, un
   comando la vuelve a borrar (`docs/copias.md`). Si no se puede anotar, no se borra y se reintenta.

### 3. Enterarse de los fallos antes que los usuarios (P1)

1. **Dado** que la API o la web dejan de responder, **entonces** llega un aviso en minutos.
2. **Dado** que ocurre un error en producción, **entonces** queda registrado con el contexto suficiente
   para reproducirlo, sin datos personales innecesarios.

### 4. Instalar la app desde las tiendas (P2)

1. **Dado** un iPhone o un Android, **entonces** se instala desde la tienda y el enlace de verificación del
   correo abre la app ya con sesión (T019 de la spec 002, que hoy solo funciona con el esquema propio).

## Reglas

- FR-001 Los datos personales y los pagos viven en la UE, en todos los proveedores (constitución).
- FR-002 Ningún secreto en el repositorio ni en las imágenes: se inyectan en el despliegue. Los de
  producción (`BETTER_AUTH_SECRET`, `INTERNAL_API_KEY`, claves de Stripe y de Google, base de datos) son
  distintos de los de local y se pueden rotar.
- FR-003 Se despliega desde CI: imágenes construidas, publicadas en un registro y desplegadas por el
  gestor; las migraciones se aplican antes de arrancar la versión nueva y un despliegue fallido no
  tumba la anterior.
- FR-004 Copias automáticas de la base de datos y de las fotos, **fuera** del servidor de la aplicación, y
  una restauración probada de verdad antes de abrir al público (una copia no probada no cuenta).
- FR-005 Los límites de peticiones (`API_RATE_LIMIT`, `AUTH_RATE_LIMIT`) están activos en producción, y
  `TRUST_PROXY` coincide con los saltos reales.
- FR-006 Un entorno de ensayo (staging) con los mismos pasos que producción, para probar despliegues y
  restauraciones sin tocar datos reales. Puede ser el mismo servidor con otra instancia.
- FR-007 Observabilidad mínima: comprobación externa de que responde, registro de errores, y métricas del
  servidor (CPU, memoria, disco). Los avisos llegan por un canal que el product owner mira.
- FR-009 El registro de borrados guarda solo un identificador opaco y una fecha, vive en el almacén de
  objetos y debe estar activo en producción (`ERASURE_LEDGER`).
- FR-008 Pagos reales solo después de Stripe en modo real (008 T002/T003) y de los textos legales.

## Fuera de alcance

Escalado horizontal, varias regiones, CDN propia, y cualquier cambio de producto.
