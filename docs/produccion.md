# Producción: configuración y secretos

Spec 012 (T008, T011). Todo se inyecta desde el gestor del servidor (Coolify o Dokploy): nada de esto va al
repositorio ni a las imágenes. Los valores de producción son **distintos** de los de local.

## La API se niega a arrancar mal configurada

Con `APP_ENV=production` la API comprueba su configuración al arrancar y, si algo está mal, no arranca y lo
lista **todo junto** (`apps/api/src/config/env.ts`). Rechaza:

| Variable                                                     | Rechaza                                                                                |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `PUBLIC_API_URL`, `WEB_ORIGINS`                              | cualquier dirección que no sea https pública (localhost, `.local`, nombres de compose) |
| `AUTH_SECRET`                                                | el valor de ejemplo del `.env.example`                                                 |
| `SMTP_URL`, `MAIL_FROM`                                      | el cazador de correo local y los remitentes `.local`                                   |
| `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`              | direcciones locales, http y las claves de ejemplo                                      |
| `INTERNAL_API_KEY`                                           | vacía o de menos de 16 caracteres                                                      |
| `TRUST_PROXY`                                                | vacía o `false`: hay que decir qué hay delante (`1` con un solo proxy)                 |
| `API_RATE_LIMIT`, `AUTH_RATE_LIMIT`, `PASSWORD_BREACH_CHECK` | apagadas                                                                               |
| `EXTRA_TRUSTED_ORIGINS`                                      | cualquier valor: es solo para desarrollo                                               |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`                  | uno sin el otro                                                                        |

En local no se pide nada de esto (`APP_ENV` vale `local` por defecto). `NODE_ENV` no sirve para distinguirlo,
porque la imagen de Docker lo fija a `production` también en tu máquina.

## Qué hay que generar

| Secreto                        | Cómo                                                    | Dónde vive                              |
| ------------------------------ | ------------------------------------------------------- | --------------------------------------- |
| `AUTH_SECRET`                  | `openssl rand -base64 48`                               | API                                     |
| `INTERNAL_API_KEY`             | `openssl rand -hex 24`                                  | API **y** servidor web (el mismo valor) |
| Contraseña de la base de datos | la crea el proveedor o `openssl rand -base64 32`        | API (`DATABASE_URL`)                    |
| Claves del almacén de fotos    | las crea el proveedor, con permiso solo sobre el bucket | API                                     |
| `GOOGLE_CLIENT_SECRET`         | consola de Google (`specs/002-identidad/google.md`)     | API                                     |
| Claves de Stripe               | panel de Stripe, en modo real                           | API                                     |

## Rotar

Rotar es lo normal si una clave se ha visto donde no debía (por ejemplo, en una captura o un registro).

- **`AUTH_SECRET`.** Cierra **todas las sesiones**, invalida los enlaces sin usar de verificación y de
  restablecer contraseña, los de revisión de sanciones (7 días) y los de las fotos de prueba, y **cambia el
  desplazamiento del área aproximada de cada cuidador** (se calcula con este secreto), de modo que el punto
  mostrado se mueve. Hazlo solo si hace falta y no a menudo. Avisa antes de rotar: la gente tendrá que volver a entrar.
- **`INTERNAL_API_KEY`.** Cambia el valor en la API y en la web a la vez. Durante el cambio, las páginas que
  la web renderiza pueden contarse contra una sola dirección unos segundos; no hay otro efecto.
- **Contraseña de la base de datos.** Crea un usuario nuevo con los mismos permisos, cambia `DATABASE_URL`,
  despliega, y borra el usuario viejo.
- **Claves del almacén de fotos.** Crea unas nuevas, despliega, comprueba que se suben y se ven fotos, y
  borra las viejas.
- **Google.** Crea un secreto nuevo en la consola, cámbialo en la API, despliega y borra el viejo (Google
  permite dos a la vez para no cortar el servicio).

## Delante de la API

El registro de la API no guarda lo que va detrás de `?` en una dirección: ahí viajan el código postal de quien busca y los
enlaces de un solo uso. **El proxy tampoco debe guardarlo.** Muchos apuntan la dirección entera si no se les dice otra cosa:
antes de abrir, busca con un código postal y comprueba que no sale en los registros del gestor.

Un solo proxy (el del gestor): `TRUST_PROXY=1`. Se comprueba una vez desplegado, antes de abrir: haz una
petición a `https://<api>/v1/health` desde tu casa y mira el registro de la API. Debe mostrar **tu** dirección
como la del cliente, no la del proxy; si ves la del proxy, `TRUST_PROXY` está vacío o mal puesto y todo el
mundo compartiría el mismo límite de peticiones.

## Fotos que nadie usa

Spec 021. Cuando el almacén no deja borrar una foto, la API lo apunta en el registro y la foto se queda. Una vez al día, a las
cuatro de la mañana de Madrid, la API lista el almacén y borra lo que ya nadie usa. Solo mira los nombres que crea ella (nunca
`erasures/`), deja los archivos de menos de 24 horas y se frena sin borrar nada si más de la mitad (y más de 20) parecen
olvidados: eso apunta a un fallo, no a basura.

`PHOTO_SWEEP` dice qué hace:

| Valor               | Qué hace                                                                      |
| ------------------- | ----------------------------------------------------------------------------- |
| `dry-run` (defecto) | Cuenta y lo escribe en el registro (`Photo sweep, dry run: …`); no borra nada |
| `on`                | Borra (`Photo sweep: looked at …, deleted …, failed …`)                       |
| `off`               | No pasa                                                                       |

El registro solo lleva cuentas, nunca nombres de archivo. Un freno o un fallo al borrar sale como error, así que llega al aviso
de errores. Al abrir se deja en `dry-run`; se pasa a `on` cuando el product owner ha visto el primer ensayo y las cifras tienen
sentido (021, T005). El guardián de arranque no la exige.

### Versiones antiguas del almacén

El almacén guarda versiones (012, T006), así que una foto borrada sigue recuperable. Para que no lo sea para siempre, las
versiones que ya no son las actuales **caducan a los 30 días**, como las copias de la base de datos (`docs/copias.md`). Es una
regla de ciclo de vida del bucket, no código; se pone al crearlo:

```json
{
  "Rules": [
    {
      "ID": "versiones-antiguas-30-dias",
      "Status": "Enabled",
      "Filter": { "Prefix": "" },
      "NoncurrentVersionExpiration": { "NoncurrentDays": 30 },
      "Expiration": { "ExpiredObjectDeleteMarker": true }
    }
  ]
}
```

```bash
aws s3api put-bucket-lifecycle-configuration --endpoint-url "$S3_ENDPOINT" \
  --bucket <bucket> --lifecycle-configuration file://ciclo.json
aws s3api get-bucket-lifecycle-configuration --endpoint-url "$S3_ENDPOINT" --bucket <bucket>
```

Comprueba con la segunda orden que la regla quedó puesta. Si el proveedor no admite `NoncurrentVersionExpiration`, no se abre
sin resolverlo: un archivo borrado seguiría ahí sin plazo. Si el plazo de las copias cambia (lo confirma el asesor legal), este
cambia con él.

## Libro del dinero

Cada movimiento de dinero queda como asiento en `ledger_entry` (spec 022), que nadie puede cambiar ni borrar. Cada día a las
cinco de la mañana, hora de Madrid, la API comprueba que cada pago cuadra con sus asientos. En el registro (`LedgerCheck`):

- Siempre una línea: `Ledger checked: N charges, M do not balance`.
- Por cada cobro que no cuadra, un error: `The ledger does not balance for booking <reserva> (charge <cobro de Stripe>): <n> cents off`.
  No lleva datos de personas.

Qué hacer con un error:

1. Busca el cobro en el panel de Stripe y la reserva con `select * from payment where booking_id = '<reserva>'` y
   `select * from ledger_entry where booking_id = '<reserva>' order by created_at`.
2. Si Stripe y `payment` dicen lo mismo, el fallo es del código: se arregla la causa (principio XI) y luego el libro, siempre
   con una migración revisada y sin editar nada. Si **falta** un asiento, se escribe el que falta con la causa que le toca; si
   **sobra** o es de más, se compensa con uno de tipo `correction` que lo cite (`corrects`), que resta. Si uno se quedó **corto**,
   hoy no hay arreglo limpio: la corrección solo resta y no se admite un segundo asiento del mismo tipo para el mismo cobro. No
   debería pasar, porque cada camino escribe las cifras del propio pago; si pasa, se decide con el product owner.
3. Si Stripe dice otra cosa (una devolución hecha a mano en su panel, un contracargo), el libro no lo sabe: apúntalo y decide con
   el product owner. Comparar con los informes de Stripe queda para cuando haya claves reales (008b).

La migración que crea el libro (0033) no admite dos pagos con la misma referencia. Las reales nunca se repiten, pero una base de
pruebas con pagos antiguos de los recorridos (`sim_e2e`) sí las tiene, y ahí falla: hay que corregirlos antes.

La protección contra cambios depende de que la API **no** entre con la cuenta dueña de las tablas: su dueño puede desactivarla
sin migración. Cómo se separan las dos cuentas está en la tarea T005 de la 012.
