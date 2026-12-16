# Plan de la spec 018: Denunciar un perfil

Sin dependencias nuevas. Se reutiliza lo común de la 016 y la 017 (recibir denuncias, límites, correos, pantallas del panel) y la
suspensión de la 011. Los contratos solo añaden campos y rutas.

## Decisiones

- **D1. Las denuncias de fichas van en `text_report`.** Ya guarda las de valoraciones y respuestas, con o sin cuenta, con su
  límite, su descarga y su borrado a los 6 meses. Gana dos columnas: la persona denunciada y la copia de su ficha. La
  alternativa, una tabla nueva, repetiría todo eso.
- **D2. La copia de la ficha va en una tabla aparte**, `profile_copy`, y varias denuncias comparten la misma si la ficha no ha
  cambiado entre ellas. La foto se copia a la zona privada del almacén, donde están las pruebas de las disputas: el original
  desaparece cuando el cuidador cambia de foto.
- **D3. Las decisiones van en `text_decision`**, con destino `profile`. Ya hay un bloqueo en la base de datos que impide editarlas
  y borrarlas. Dos medidas a la vez son dos filas con el mismo motivo.
- **D4. Lo que está oculto se calcula, no se apunta.** `profile_measure` guarda qué nombre o qué presentación se ocultó. La ficha está
  oculta **mientras el valor actual sea ese mismo**, sin contar mayúsculas ni espacios. Así vuelve sola al corregirla, se oculta
  otra vez si alguien recupera el texto anterior, y los módulos de perfil y de oferta no tienen que avisar a nadie.
- **D5. «Oculta» no es lo mismo que «apagada».** Hoy una misma condición decide si alguien se ve, puede guardar su oferta y puede
  aceptar solicitudes. Si la ficha oculta usara esa condición, el cuidador no podría corregirla ni aceptar lo que ya tenía. Se
  separa en dos: la actual y una nueva, «visible», que usan la búsqueda, la ficha pública, las páginas para buscadores,
  las solicitudes nuevas y los sustitutos (016).
- **D6. Retirar la foto la borra del perfil y del almacén público**, y guarda su huella para no admitir el mismo archivo otra vez.
  Fuera de la búsqueda la deja la regla que ya existe (005 FR-001), sin código nuevo.
- **D7. Suspender usa la 011 entera:** cierra sesiones, cancela lo pendiente con devolución, envía el motivo y permite recurrir.
  Se separa la parte que escribe la suspensión para usarla en la misma operación que cierra las denuncias de la ficha; si algo
  falla, no queda ninguna de las dos a medias.
- **D8. Un módulo nuevo, `profile-reports`.** Las piezas comunes salen de `reviews` a `reports`, sin cambiar lo que hacen: sus pruebas
  pasan tal cual.
- **D9. Panel: pestaña propia, «Fichas».** Lleva otra comparación (antes y ahora) y otras medidas. Reutiliza la columna, las
  denuncias, las decisiones y el formulario de la 017, que ganará poder marcar varias medidas.

## Modelo de datos

- `text_report`: `sitter_id` (se borra con la cuenta) y `copy_id`. Una denuncia apunta a una respuesta, a una valoración o a una
  ficha, solo a una. Para las fichas, una denuncia **abierta** por persona o correo, no una para siempre (FR-005).
- `profile_copy`: persona, nombre, inicial, ciudad, presentación, clave privada de la foto y fecha. Se borra con la cuenta o 6 meses
  después de la última decisión.
- `profile_measure`: una fila por persona, con el nombre y la presentación ocultos, la huella de la foto retirada, el motivo, la
  fecha y quién la tomó. Se borra con la cuenta.
- La migración solo añade; no cambia ni borra datos.

## Contratos (solo añadidos)

- `POST /v1/sitters/{id}/reports` con `{ reason, details, name?, email? }`. 204, 404, 409, 422 y 429, como en la 017.
- `GET /v1/admin/profile-reports`: las que esperan y las que tienen una medida, con las **ya corregidas** señaladas.
- `GET /v1/admin/profile-reports/{sitterId}`: ficha denunciada y actual, denuncias, decisiones, `options` y `conflict`.
- `GET /v1/admin/profile-copies/{id}/photo`: la foto de la copia, solo para el equipo.
- `PUT /v1/admin/sitters/{id}/decision` con `{ outcomes, hide?, until?, reason, version }`. `version` llega con la ficha: si el
  cuidador la cambió mientras se miraba, 409 `PROFILE_CHANGED`, para no ocultar ni borrar algo que nadie ha visto. `hide` dice si el problema está en el nombre, en la
  presentación o en ambos. 204, 403, 404, 409 y 422.
- `GET /v1/me/sitter-offer`, o la respuesta del perfil propio: `measure`, con lo que hay que cambiar y el motivo.
- `PUT /v1/me/photo`: 422 si es la foto retirada.
- `GET /v1/me/export`: `profileReports` y la medida que tenga esa persona.

## Pruebas

- **Dominio:** motivos y detalle, combinaciones de medidas, conflicto de interés y cuándo un texto cuenta como corregido.
- **API de extremo a extremo:** la ficha oculta no sale en la búsqueda, su dirección, los buscadores, los sustitutos ni las
  solicitudes nuevas; se puede corregir y vuelve sola; una solicitud anterior se puede aceptar; la copia no cambia aunque
  cambie la ficha; la foto de la copia no se puede abrir sin ser del equipo.
- **Regresión:** las pruebas de la 011, la 016 y la 017 pasan sin tocarlas.
- **Navegador:** denunciar, ocultar, corregir y volver a verse, en móvil y escritorio, con la auditoría de accesibilidad.

## Riesgos

- **Que una ficha oculta se vea por alguna vía.** Una sola condición para todas, y una prueba que las recorre. Lo que un buscador
  externo ya guardó tarda lo que tarde en volver a pasar.
- **Corregir de forma mínima:** cambiar una letra devuelve la ficha. Es el precio de que vuelva sola. El panel señala las corregidas y
  muestra el cambio; si se repite, existe la suspensión.
- **La huella solo reconoce el mismo archivo.** Una foto recortada o guardada de nuevo pasa. Para más haría falta un servicio de
  comparación de imágenes, que está fuera de alcance.
- **Separar «visible» de «apagada»** toca la búsqueda y las reservas. Se hace en una tarea propia, sin medidas todavía, para que
  cualquier fallo se vea solo.
