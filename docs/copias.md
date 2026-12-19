# Copias de seguridad y restauración

Spec 012 (FR-004, T012). Una copia que no se ha restaurado nunca no cuenta: el ensayo de abajo se hace antes
de abrir al público y después de cada cambio importante en cómo se guardan los datos.

## Qué se copia

| Dato                                                         | Dónde vive                     | Copia                                                                                                 |
| ------------------------------------------------------------ | ------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Base de datos (cuentas, reservas, pagos, chat, valoraciones) | Postgres gestionado (Scaleway) | Copias automáticas del proveedor **y** un volcado propio diario fuera de ese proveedor                |
| Fotos y pruebas de disputas                                  | Almacén de objetos             | Versiones activadas (las antiguas caducan a los 30 días), y copia periódica a otro proveedor o región |
| Registro de borrados (`erasures/`)                           | Almacén de objetos             | Va con las fotos; es lo que permite no resucitar cuentas (abajo)                                      |
| Secretos                                                     | Gestor del servidor            | No van en las copias; se guardan aparte (`docs/produccion.md`)                                        |

Frecuencia y plazo propuestos, por confirmar con el asesor legal (002 T017): volcado diario, 30 días. El
plazo importa para la política de privacidad: lo que una persona borra sigue en las copias hasta que caduquen.

## El problema de restaurar: las cuentas borradas reaparecen

Una copia es más vieja que las personas que pidieron borrarse después de hacerla. Restaurarla las trae de
vuelta con todos sus datos, y eso incumple el RGPD. Por eso, **al borrar una cuenta, la API anota su
identificador y la fecha (nada más) en el almacén de objetos**, que no se revierte al restaurar la base de
datos. Tras restaurar, se vuelven a borrar.

- Primero se anota, después se borra. Si no se puede anotar (almacén caído), no se borra y la API responde
  503: se reintenta más tarde. Si el borrado falla tras anotar, se quita la anotación.
- Reaplicar es seguro repetirlo y no pide que las reservas estén liquidadas: eso se decidió cuando la persona
  lo pidió. Lo que la ley obliga a conservar se conserva igual que en el primer borrado.
- `ERASURE_LEDGER` debe estar activo en producción (el guardián de arranque lo exige).

## Hacer una copia

Con el cliente de Postgres 18 (por ejemplo `docker run --rm postgres:18 ...`):

```bash
pg_dump --format=custom --no-owner --no-privileges "$DATABASE_URL" --file cuidacola-$(date +%F).dump
```

Se sube cifrada al almacén de copias, con un nombre con fecha. Se vigila que **llegue** una cada día (un aviso
si falta), no solo que el trabajo termine.

## Restaurar

1. **Parar la API** para que nadie escriba mientras tanto.
2. Crear una base de datos **vacía** con PostGIS (`create extension postgis`) y restaurar en ella, sin
   `--clean`: `pg_restore --no-owner --no-privileges --exit-on-error -d <base-nueva> cuidacola-FECHA.dump`.
3. **Volver a aplicar los borrados** contra esa base, con las credenciales del almacén de producción:

   ```bash
   DATABASE_URL=<base-nueva> node dist/database/reapply-erasures.cli.js
   ```

   Dice cuántas anotaciones hay y a cuántas personas ha tenido que volver a borrar.
4. Apuntar la API a la base nueva (`DATABASE_URL`), arrancarla y mirar `/v1/health`.
5. Las **reservas y pagos** posteriores a la copia se han perdido: se cruzan con el panel de Stripe, que sí
   las conoce, antes de abrir. Es el motivo para copiar a diario.

## Ensayo

Contra el stack local (`docker compose up --build --wait`):

```bash
node scripts/restore-drill.mjs
```

Registra dos personas, hace una copia, borra a una por la API, restaura la copia en una base de pruebas,
comprueba que la borrada **ha reaparecido** y que `reapply-erasures` la vuelve a borrar sin tocar a la otra.
Falla con un mensaje claro si algo no ocurre. En producción el mismo ensayo se hace en el entorno de ensayo,
con una copia real del volcado diario (T018).
