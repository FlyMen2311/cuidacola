# Spec 021: Fotos que nadie usa

Estado: **borrador**, pendiente de aprobar por el product owner, con las preguntas del final. Plan y tareas, también en borrador.
Depende de la 005 (fotos), la 010 (pruebas de disputas), la 018 (copias de fotos denunciadas) y la 019 (galería), todas en uso.
Recoge el problema abierto en `HANDOFF.md` desde la 005.

## Qué y para qué

Cuando alguien cambia o borra una foto (la suya, la de su mascota o una de su galería), la API borra el archivo del almacén.
Si el almacén falla en ese momento, hoy solo se apunta en el registro de errores y **el archivo se queda para siempre**. Lo mismo
pasa si la API se cae justo después de guardar una foto y antes de anotarla en la base de datos.

Importa por dos razones:

- **Privacidad (RGPD):** quien borra la foto de su cara o de su casa espera que desaparezca. Una copia que nadie usa y nadie
  ve sigue siendo un dato suyo guardado sin motivo.
- **Coste:** el almacén se paga por lo que ocupa, y los archivos olvidados solo crecen.

Nadie de fuera nota nada: es trabajo interno. Por eso esta spec no tiene pantallas.

## Historias

### 1. Lo que borro desaparece (P1)

Como persona que usa Cuidacola, cuando cambio o quito una foto quiero que el archivo deje de existir, aunque el almacén fallara
la primera vez.

**Aceptación:**

1. **Dado** que el almacén rechaza borrar una foto que alguien quitó, **cuando** pasa la limpieza siguiente, **entonces** el archivo
   ya no está.
2. **Dado** que la API guardó una foto pero no llegó a anotarla, **cuando** pasa la limpieza, **entonces** el archivo se borra.

### 2. Lo que se usa no se toca (P1)

Como equipo, quiero que la limpieza nunca borre una foto que alguien está usando o que hace falta para decidir algo.

**Aceptación:**

1. **Dado** cualquier foto anotada (cara, mascota, galería en sus dos tamaños, foto de la copia de una ficha denunciada, prueba de
   disputa o copia de una foto denunciada), **entonces** la limpieza no la borra.
2. **Dado** que alguien está subiendo una foto ahora mismo, **entonces** la limpieza no la borra aunque aún no esté anotada.
3. **Dado** que la limpieza no puede leer la base de datos, **entonces** no borra nada.

## Reglas

- FR-001 Una tarea periódica de la API compara los archivos del almacén con las fotos anotadas en la base de datos y borra los
  que no estén anotados.
- FR-002 Solo borra archivos con más de **24 horas**, para no tocar una subida a medias.
- FR-003 Solo mira los nombres que crea la API (fotos públicas, pruebas, copias denunciadas). No toca nada más del almacén, en
  particular las marcas de cuentas borradas (`erasures/`), que hacen falta al restaurar una copia (012, T012).
- FR-004 Tiene un **modo de ensayo** que solo cuenta lo que borraría, sin borrar. En producción se ejecuta así la primera vez.
- FR-005 Si un borrado falla, lo intenta en la vuelta siguiente. Si pasa de un número de archivos de golpe (por ejemplo, más de la
  mitad del almacén), se para y avisa: es más probable un fallo de lectura que tanta basura.
- FR-006 Cada vuelta deja en el registro cuántos archivos miró, cuántos borró y cuántos fallaron, sin nombres de personas.
- FR-007 Las versiones antiguas que guarda el almacén (012, T006) caducan a los **30 días**, como las copias de la base de datos.
  Si no, un archivo borrado seguiría recuperable para siempre.

## Cómo se mide

- Tras una vuelta en ensayo con datos de prueba, ningún archivo anotado desaparece y todos los no anotados de más de 24 horas sí.
- En producción, el primer ensayo dice cuántos archivos sobran. Después de la primera vuelta real, el siguiente ensayo dice cero.

## Casos límite

- **Una foto denunciada cuyo dueño la quita:** la copia de `reported/` sigue anotada mientras haya una denuncia que la use (018) y
  se borra cuando ya no.
- **Una cuenta borrada:** sus fotos ya se borran al borrar la cuenta. Si alguna falló, la limpieza la recoge, porque ya no está
  anotada.
- **Dos copias de la API a la vez:** las dos pueden pasar; borrar dos veces el mismo archivo no hace daño.
- **Restaurar una copia de la base de datos:** las fotos anotadas en la copia restaurada que ya no estén en el almacén no se
  pueden recuperar con esta spec. Eso lo cubre la caducidad de versiones (FR-007) y el procedimiento de `docs/copias.md`.

## Preguntas para el product owner

1. ¿Una vuelta al día, de madrugada? (Propuesta: sí.)
2. ¿24 horas de margen antes de borrar un archivo sin anotar? (Propuesta: sí.)
3. ¿30 días para las versiones antiguas del almacén, igual que las copias? (Propuesta: sí, a confirmar con el asesor legal como
   el resto de plazos.)

## Fuera de alcance

- Cambiar cómo se suben o se borran las fotos hoy.
- Una pantalla para el equipo: basta el registro y el aviso.
- Las fotos que se guardan en el propio móvil.
