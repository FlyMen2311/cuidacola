# Plan de la spec 019: Galería de fotos del cuidador

Sin dependencias nuevas, salvo la de la D15: la app ya sabe elegir fotos (`expo-image-picker`, que también permite elegir varias) y la API ya las
limpia, las guarda y las retira. Los contratos solo añaden campos y rutas.

## Decisiones

- **D1. Un módulo nuevo, `gallery`,** con sus reglas (cuántas caben, orden, descripción) y una tabla propia. La foto de perfil no
  se toca: sigue en `profile`, con su recorte cuadrado y su papel en la búsqueda.
- **D2. Cada foto se guarda en dos tamaños:** uno grande para abrirla (1600 px de lado mayor, sin recortar) y otro pequeño para la
  ficha (640 px). Con uno solo, ocho fotos grandes harían imposible el límite de 2,5 segundos con 4G. El pequeño lleva el mismo
  nombre con `-s`, así que se borran juntos sin apuntar nada más. También se guardan el ancho y el alto, para reservar el hueco
  y que la página no salte al cargar.
- **D3. Se sube de una en una,** aunque se elijan varias. Cada foto es una petición: si una falla, las demás quedan (historia 1.3), y
  no hay que cambiar el límite de 5 MB por archivo. El máximo de 8 se comprueba con la ficha bloqueada, para que dos subidas a la
  vez no lo pasen.
- **D4. El orden y las descripciones se guardan enteros:** la app manda la lista completa. Si no coincide con las fotos que hay
  (otra pestaña añadió o quitó una), 409 y la pantalla se vuelve a cargar. La primera de la lista es la principal.
- **D5. Se ordena con botones, «Antes» y «Después», no arrastrando.** Funciona igual en móvil, con teclado y con lector de pantalla, y no
  pide otra dependencia.
- **D6. La galería se publica por la misma vía que la ficha.** Va dentro de `GET /v1/sitters/{id}`, que ya no responde con la ficha
  oculta, apagada o suspendida. No hay ruta pública de galería que proteger aparte (FR-009).
- **D7. El visor es una pantalla encima de la ficha,** con su posición («3 de 8»), botones, teclado (flechas y Escape) y el dedo. Al cerrarlo,
  el foco vuelve a la foto que se abrió. Solo se cargan la foto abierta y las dos de al lado.
- **D8. Denunciar: la copia de la 018 crece,** no se duplica. Las fotos de la copia van en una tabla hija. La «versión» de la ficha,
  que evita decidir sobre algo que ya cambió, incluye la galería.
- **D9. Retirar fotos de la galería es una medida nueva, `gallery_removed`,** con la lista de las que se retiran. `photo_removed` sigue
  siendo la de perfil, así que lo guardado y lo que ya usa el panel no cambia. Se puede juntar con retirar la foto de perfil y con
  ocultar la ficha, con un solo motivo. Nunca oculta la ficha por sí sola.
- **D10. Las huellas de las retiradas van en una tabla,** porque pueden ser varias y de decisiones distintas. Se guardan las de los dos
  tamaños, porque el pequeño también se puede descargar de la ficha. Ninguna se puede volver a
  subir, ni a la galería ni como foto de perfil. Deshacer la medida borra las huellas; las fotos las vuelve a subir el cuidador,
  como ya pasa con la de perfil.
- **D11. Los buscadores siguen viendo la foto de perfil** como imagen de la ficha. Poner la casa de alguien en una vista previa que se
  comparte por mensajería es más de lo que ha elegido enseñar.

## Modelo de datos

- `gallery_photo`: persona, posición, clave del archivo, ancho, alto, descripción opcional y fecha. Se borra con la cuenta.
- `profile_copy_photo`: copia de la ficha, posición, clave privada y descripción. Se borra con su copia, por la cuenta o a los 6
  meses (018 FR-014).
- `removed_photo`: persona, huella, motivo, fecha y quién la retiró. Se borra con la cuenta o al deshacer la medida.
- `text_decision`: admite el resultado `gallery_removed`. No cambia nada de lo escrito.
- La migración solo añade.

## Contratos (solo añadidos)

- `GET /v1/me/gallery`: mis fotos en orden, con su descripción, y cuántas caben.
- `POST /v1/me/gallery`: una imagen, como la foto de perfil. 201 con la foto; 409 `GALLERY_FULL`; 409 `SITTER_MODE_OFF` con el modo
  cuidador apagado; 413; 422 si no se puede leer o `PHOTO_REMOVED`.
- `PUT /v1/me/gallery`: `[{ id, caption }]`, en orden. 204; 409 `GALLERY_CHANGED`; 422 si la descripción pasa de 100 caracteres.
- `DELETE /v1/me/gallery/{id}`: 204 o 404.
- `GET /v1/sitters/{id}`: `gallery`, con la dirección grande, la pequeña, el ancho, el alto y la descripción. Lista vacía si no hay.
- `GET /v1/me`: `measure.gallery`, con el motivo, si le han retirado alguna y todavía no se ha dado por enterado (D12).
- `POST /v1/me/measure/seen`: 204. Quita ese aviso.
- `GET /v1/admin/profile-reports/{sitterId}`: `gallery` en `now` y en cada copia, y `gallery_removed` en `options`.
- `GET /v1/admin/profile-copies/{id}/gallery/{position}`: la foto de la copia, solo para el equipo.
- `PUT /v1/admin/sitters/{id}/decision`: `photos`, las que se retiran, obligatorio con `gallery_removed`. Hasta tres medidas.
- `GET /v1/me/export`: `gallery`.

**D12. El aviso de la galería se cierra a mano.** Los de la 018 se van solos al corregir. Aquí no hay nada que corregir: la foto ya no
está y la ficha se ve. El aviso dice el motivo y tiene un botón «Entendido». El correo sale igual.

**D13. En el navegador, la foto se reduce antes de enviarla.** En la T010 se vio que las de 48 megapíxeles pasan de 5 MB y se
rechazan, y que con 4G lento cuatro fotos tardan más de dos minutos. Si el archivo pesa más de 1 MB, el navegador lo dibuja a 1600 px
de lado mayor, que es lo que guarda el servidor (D2), y lo envía en JPEG con calidad 0,9. Probado en Chromium, WebKit y Firefox: de
3,4 MB a 280-540 KB y de 13,9 MB a 290-580 KB, en un segundo como mucho, bien orientada y sin metadatos. El servidor no cambia: sigue
con su límite y vuelve a limpiar lo que llega. Si el navegador no puede abrir el archivo, se envía tal cual y responde el servidor.
Solo en la galería. La app instalada no cambia: el selector del móvil baja la calidad,
pero no el tamaño. Probado en un Android virtual el 2026-12-17: dos fotos de 12 megapíxeles entran bien orientadas y una de 48 se rechaza
por pasar de 5 MB, con su motivo. Lo resuelve la D15.

**D14. Código propio de la web (principio VIII).** `components/ui/picture.web.tsx`, porque la imagen de React Native va vacía en lo que
manda el servidor y la ficha no cumplía los 2,5 segundos (T010), y `features/gallery/lighten.web.ts`, porque la D13 usa el lienzo del
navegador. Cada uno tiene su pareja para el móvil.

**D15. En la app instalada, también.** `lighten.ts` hace lo mismo que la D13 con `expo-image-manipulator`, el componente oficial de Expo
(versión 58, la de la app): 1600 px de lado mayor, JPEG con calidad 0,9 y solo si pesa más de 1 MB. Las PNG y WebP salen en PNG, para no perder lo
transparente: el componente no sabe poner fondo blanco en el móvil. La foto se abre ya reducida, así que una enorme no llena la memoria. Es la única dependencia nueva y se
justifica porque nada de lo instalado sabe guardar una foto a otro tamaño (principio IX). Si falla, se envía la original y responde el
servidor. El archivo temporal se borra al terminar. Al ser un componente nativo, hay que volver a compilar la app.

## Pruebas

- **Dominio:** máximo, orden, descripción, combinaciones de medidas y conflicto de interés.
- **API de extremo a extremo:** subir, ordenar, quitar; dos subidas a la vez con 7 fotos dejan 8; los archivos salen sin metadatos y se borran
  los dos tamaños; la galería no se ve con la ficha oculta, apagada o suspendida; la copia no cambia aunque cambie la galería;
  retirar dos de cinco deja tres y la ficha visible; la retirada no vuelve a entrar por ningún sitio.
- **Regresión:** las pruebas de la 005 y la 018 pasan sin tocar lo que comprueban.
- **Seguridad y privacidad** (puerta de calidad de la constitución): nadie ve, ordena ni quita lo de otra persona; las copias solo las
  ve el equipo; los archivos no llevan metadatos; los límites de tamaño y de peticiones se cumplen; nada queda sin borrar.
- **Android, en el emulador:** tres fotos a la vez, una de 48 megapíxeles y otra girada, entran derechas y a 1600 px.
- **Navegador:** una foto de más de 5 MB entra, derecha y ligera, y una vez retirada no vuelve a entrar; subir varias, ordenarlas, verlas con el dedo y con el teclado, denunciar y retirar una, en móvil y escritorio, con la
  auditoría de accesibilidad.

## Riesgos

- **Tamaño del almacén:** unos 4 MB por cuidador con la galería llena. Asumible; se anota en `docs/produccion.md` para el coste y las copias.
- **Peso de la ficha:** solo se cargan las primeras fotos pequeñas y el resto al acercarse. Se mide antes de cerrar, en la T010.
- **Enseñar de más:** una foto de casa puede dar pistas de dónde vive alguien. Se quitan los metadatos y se avisa al subir, pero lo
  que se ve en la foto lo decide cada uno.
- **La dirección directa de una foto** sigue respondiendo a quien la guardó mientras la ficha está oculta, como ya pasa con la de
  perfil. Deja de hacerlo al quitarla, al retirarla o al borrar la cuenta.
- **La huella solo reconoce el mismo archivo,** como en la 018: recortada o guardada de nuevo, pasa.
  Con la D13 también pasa la misma foto si se sube desde otro navegador, porque cada uno la reduce a su manera; desde el mismo, se rechaza.
  El equipo la puede volver a retirar.
