# Plan de la spec 021: Fotos que nadie usa

Sin dependencias nuevas, sin migraciones y sin pantallas. Todo vive en el módulo `media` de la API, con un adaptador por cada sitio
donde se anotan fotos.

## Decisiones

**D1. Lista de lo que se usa, no de lo que sobra.** La tarea lee del almacén los nombres bajo los prefijos de la API y les quita los
anotados. Lo anotado sale de una sola consulta que junta `profile.photo_key`, `pet.photo_key`, `gallery_photo.photo_key` (y su tamaño
pequeño con `galleryFiles`), `profile_copy.photo_key`, `profile_copy_photo.photo_key`, `dispute_photo.key` y las copias de `reported/`
que aún usa alguna denuncia (la misma regla que `ProfileReportRepository.unused`). Si mañana una tabla nueva guarda fotos, una prueba
falla hasta que se añada aquí (D5).

**D2. El puerto `PhotoStorage` aprende a listar.** `list(prefix)` devuelve nombre y fecha de cada archivo, por páginas (`ListObjectsV2`
de S3, que también tiene Garage). Solo se listan los nombres que cumplen `PHOTO_KEY`, `EVIDENCE_KEY` o `REPORTED_KEY`: así nunca se
tocan `erasures/` ni nada que no haya creado la API (FR-003).

**D3. El margen y el freno.** Solo cuentan los archivos con más de 24 horas (FR-002). Si lo que sobra pasa de la mitad de lo listado,
no borra nada y escribe un error (FR-005): el registro de errores ya avisa (012, T013).

**D4. Cuándo pasa.** Un `setInterval` en `MediaModule`, como los barridos de reservas, pagos y disputas, una vez al día. Una variable nueva, `PHOTO_SWEEP=off|dry-run|on`, por defecto `dry-run`: en producción
se pasa a `on` después de ver el primer ensayo (FR-004, T005). El guardián de producción no la exige.

**D5. Pruebas.** Unitarias de la regla (margen, freno, prefijos) con un almacén en memoria. Una de integración con Postgres y Garage
que anota una foto de cada clase, deja archivos sueltos y comprueba que solo se van los sueltos. Otra que lee el esquema y falla si
aparece una columna `photo_key` o `key` de fotos que la consulta de D1 no conoce.

**D6. Versiones antiguas del almacén (FR-007).** Es configuración del cubo de Scaleway, no código: regla de ciclo de vida que caduca
versiones no actuales a los 30 días. Se escribe en `docs/produccion.md` y se aplica con la 012 (T006).

## Cómo cumple la constitución

- **Privacidad:** borra datos personales que ya nadie usa; el registro solo lleva cuentas, sin nombres ni claves de personas (FR-006).
- **Spec primero:** sin código hasta aprobar spec y plan.
- **Probado:** las reglas con pruebas antes del código; la de integración con los mismos contenedores que CI.

## Riesgos

- **Borrar algo que sí se usa** porque una tabla guarda fotos y la consulta no lo sabe: lo cubren la prueba del esquema (D5), el freno
  (D3) y el ensayo previo en producción (FR-004).
- **Almacenes grandes:** listar millones de archivos es lento. Con nuestro tamaño son miles; si crece, se reparte por prefijos.
