# Plan de la spec 012: Lanzamiento

Estado: **aprobado el 2026-12-19** por el product owner, con lo que propone al final.
La spec se aprobó el 2026-12-13 sin plan. Este plan, escrito el 2026-12-19,
recoge cómo se está haciendo: a diferencia de los demás planes retrospectivos, casi todo está por hacer y espera a las tareas del
product owner (T001 a T003). No cambia nada.

## Decisiones

**D1. Una sola definición de despliegue para ensayo y producción.** `compose.production.yaml` (solo API y web, sin puertos publicados,
todas las variables obligatorias) se despliega en el servidor de Hetzner con el gestor (Coolify o Dokploy). El ensayo (FR-006) es el
mismo fichero con otros valores (T010).

**D2. Imágenes construidas y publicadas desde CI** (FR-003): `.github/workflows/release.yml`, lanzado a mano, con las acciones fijadas
por SHA. La imagen de la web se construye para un entorno, porque Expo incrusta la dirección de la API. Las migraciones corren como un
servicio aparte (`migrate`) antes de arrancar la API.

**D3. Los datos personales y el dinero viven en servicios gestionados de la UE** (FR-001): Postgres con PostGIS y almacenamiento de
objetos en Scaleway, con copias que no dependen de nuestro servidor.

**D4. Dos cuentas de base de datos** (T005, desde la revisión de seguridad de la 022): las migraciones usan la cuenta dueña de las
tablas; la API, otra sin superusuario, sin ser dueña y sin `UPDATE`, `DELETE` ni `TRUNCATE` en las tablas de solo inserción. Cuando
esté hecho, esas tablas no se podrán cambiar ni siquiera tomando la API; hoy sí (revisión de la 022).

**D5. Lo borrado no vuelve con una copia** (historia 2.2, FR-009): al borrar una cuenta, la API anota un identificador opaco en el
almacén de objetos antes de borrar; tras restaurar, `reapply-erasures` lo vuelve a borrar. Si no se puede anotar, no se borra
(`TRY_LATER`). El procedimiento está en `docs/copias.md` y el ensayo se repite con `node scripts/restore-drill.mjs`.

**D6. La API se niega a arrancar mal configurada** (FR-002, FR-005): con `APP_ENV=production`, `config/env.ts` exige `TRUST_PROXY`, los
límites de peticiones y la comprobación de contraseñas filtradas, y rechaza las claves de ejemplo y un correo local.

**D7. Salud desde fuera** (FR-007): `/v1/health` comprueba la base de datos y la web responde en `/healthz`; falta quien los mire desde
fuera y el registro de errores (T013).

## Cómo cumple la constitución

- **I. La spec va primero:** aprobada el 2026-12-13; este es su plan.
- **VII. Privacidad:** datos en la UE (D3) y borrado que resiste a las copias (D5).
- **X. Reproducible:** el mismo compose en ensayo y producción (D1), imágenes de CI (D2) y el ensayo de restauración (D5).
- **Puertas de calidad:** T019 es la revisión final de seguridad y privacidad.

## Huecos encontrados al escribir los planes de las specs anteriores

Tres cosas que otras specs dejan para el lanzamiento y que no tienen tarea aquí:

- **Teselas del mapa propias** (005, FR-009b): pasar de OpenFreeMap a PMTiles de Protomaps alojado por nosotros, antes de abrir.
- **Un segundo administrador** (010, FR-011, y 011, T002b): la revisión de una disputa o de una sanción la decide otra persona; con uno
  solo, una revisión se queda sin decidir y, en una disputa, el dinero retenido.
- **El crédito de GeoNames visible en la app** (005, «Fuera de alcance»): ya está (`es.json`, `search.credit`); solo hay que tacharlo
  de la lista de la 005.

Si se aprueba, propongo añadir a esta spec las tareas de las teselas y del segundo administrador, en una PR de documentos.
