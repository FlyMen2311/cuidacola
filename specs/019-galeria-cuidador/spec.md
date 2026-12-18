# Spec 019: Galería de fotos del cuidador

Estado: **aprobada el 2026-12-17** por el product owner, con las cuatro decisiones del final, y hecha el mismo día. Plan aprobado el mismo día.
Enmienda del 2026-12-17: las fotos se reducen en el navegador antes de enviarlas (FR-003; plan, D13).
Segunda enmienda del 2026-12-17: también en la app instalada (FR-003; plan, D15).
Depende de la 004 (perfil de cuidador), la 005 (búsqueda y ficha pública) y la 018 (denuncia de fichas), todas en uso.
Recoge lo que quedó pendiente de la galería en la 015 (T004).

## Qué y para qué

Hoy la ficha de un cuidador tiene una sola foto: su cara. Quien va a dejar a su animal en casa de un desconocido quiere ver
también **dónde va a estar**: el salón, el patio, por dónde pasea. Sin eso tiene que preguntarlo por el chat o fiarse.

Con esta spec el cuidador puede añadir unas pocas fotos de su casa y de cómo cuida, y cualquiera las ve en su ficha.

## Qué hace la competencia

- **Rover:** según su ayuda, se pueden subir todas las fotos que se quieran, recomienda al menos 4 y la primera es la que más se
  ve. También enseña en la ficha las fotos enviadas a clientes en cuidados anteriores, y en su foro hay quejas de cuidadores a
  los que se les hicieron públicas sin esperarlo.
- **Gudog:** las fichas públicas encontradas enseñan un contador de fotos, de 5 a 33.

Son datos de buscador, no de probar las apps: hay que confirmarlos antes de usarlos fuera.

Nuestra diferencia: pocas fotos y elegidas, ninguna publicada sin que el cuidador la suba él mismo, y una forma de avisar si una
no es suya.

## Historias

### 1. Enseñar mi casa (P1)

1. **Dado** que tengo el modo cuidador, **cuando** abro mi oferta, **entonces** veo mis fotos, cuántas me quedan y qué
   conviene enseñar: dónde duermen, el patio o el balcón, los paseos.
2. **Cuando** elijo una o varias fotos, **entonces** se suben, veo cómo va cada una y aparecen en mi ficha sin ningún paso más.
3. **Cuando** una no se puede subir, **entonces** se me dice cuál y por qué, y las demás siguen.
4. **Cuando** cambio el orden o quito una, **entonces** la ficha cambia al momento. La primera es la que más se ve.

### 2. Ver dónde va a estar mi animal (P1)

1. **Dada** una ficha con galería, **cuando** la abro, **entonces** veo las fotos cerca del principio, sin tener que entrar en mi
   cuenta.
2. **Cuando** toco una, **entonces** la veo grande y puedo pasar a las demás con el dedo, con botones o con el teclado, y cerrarla.
3. **Dada** una ficha sin galería, **entonces** no aparece ningún hueco ni un aviso que haga quedar mal al cuidador.

### 3. Avisar de una foto (P1)

1. **Dado** que una foto de la galería no es suya, ofende o enseña datos de alguien, **entonces** la denuncio con el mismo
   formulario de la ficha (018). No hay otro formulario.
2. **Dado** que soy del equipo, **entonces** veo las fotos como estaban al denunciar y como están ahora, y puedo retirar solo las
   que incumplen.
3. **Dado** que me han retirado una foto de la galería, **entonces** recibo el motivo por correo y en mi cuenta, y mi ficha
   **sigue viéndose** con las demás.

## Reglas

- FR-001 La galería es aparte de la foto de perfil, que sigue siendo obligatoria para salir en la búsqueda (005).
- FR-002 Es opcional: no tenerla no oculta la ficha ni la baja en la búsqueda.
- FR-003 Máximo de **8 fotos** por cuidador. Los tipos y el tamaño de archivo son los de la foto de perfil. Las que
  pesan más de 1 MB se reducen antes de enviarlas, en el navegador y en la app: las de un móvil con mucha resolución también entran, y subirlas gasta menos datos.
- FR-004 Las fotos se guardan sin metadatos, porque muchas llevan dentro el lugar exacto donde se hicieron. Al subirlas se avisa
  de no enseñar el portal, el número de la casa, una llave ni la cara de un menor.
- FR-005 Solo entran fotos que el cuidador sube él mismo. Nunca se publican las del chat, las de una disputa ni las de una
  reserva.
- FR-006 La foto no se recorta al guardarla. En la ficha se enseña recortada por igual y, al abrirla, entera.
- FR-007 Cada foto puede llevar una descripción corta y opcional, de hasta 100 caracteres. Se ve al abrirla y la leen
  los lectores de pantalla. Sin ella se lee «Foto 2 de 5 de Vera».
- FR-008 La galería se ve en la ficha pública con o sin cuenta. La tarjeta de la búsqueda y el mapa no cambian.
- FR-009 Mientras la ficha no se ve (modo apagado, oculta o suspendida), la galería tampoco. El cuidador la conserva.
- FR-010 Quitar una foto la borra de verdad, también su archivo, salvo la copia de una denuncia (FR-011).
- FR-011 La copia que se guarda al denunciar una ficha (018 FR-003) incluye la galería y sus descripciones, con la misma
  privacidad y los mismos plazos de borrado.
- FR-012 El equipo puede retirar una, varias o todas las fotos de la galería. Cuenta como «retirar la foto» de la 018: motivo
  escrito, registro que no se borra, correo al cuidador y a quien denunció, y otra persona del equipo para deshacerlo. El
  mismo archivo no se puede volver a subir. Excepción que acepta el product owner (2026-12-17, plan, D13): desde otro navegador
  u otro móvil, una foto de más de 1 MB llega reducida de otra manera y no se reconoce; el equipo puede retirarla otra vez.
- FR-013 Una descripción que incumple se retira junto con su foto.
- FR-014 Las fotos de la galería salen en los datos que descarga el cuidador y se borran con su cuenta.
- FR-015 Sin comisión, posición ni insignia por tener más fotos.

## Cómo se mide

- Añadir cuatro fotos cuesta **menos de un minuto** con una conexión normal.
- **La mitad de los cuidadores activos** tiene al menos 3 fotos a los dos meses del lanzamiento.
- Con galería, la ficha enseña su nombre, precio y primera foto en **menos de 2,5 segundos** en un móvil medio con 4G.
- Los cuidadores con galería reciben **más solicitudes por persona** que los que no la tienen, a los dos meses del lanzamiento. Se
  mira con los datos que ya hay y solo con totales. No se cuentan visitas ni se sigue a nadie.

## Casos límite

- **Se corta la conexión a mitad:** se conservan las que ya subieron y se puede reintentar el resto.
- **Sube más de las que caben:** entran las primeras y se le dice cuáles no.
- **La misma foto dos veces:** se permite; es su galería.
- **Cambia la galería mientras el equipo la mira:** el equipo lo ve antes de decidir, como en la 018.
- **Le retiran todas:** la ficha se queda como si no tuviera galería.
- **La foto de perfil también incumple:** se retiran las dos en la misma decisión, y sin foto de perfil no sale en la búsqueda.
- **Sale el animal de un cliente:** el aviso de subida recuerda que hace falta permiso. Si el dueño se queja, la denuncia.

## Decisiones del product owner (2026-12-17)

1. **Máximo 8 fotos.** Bastan para ver la casa y obligan a elegir. Con 20 la ficha pesa más y hay más que revisar.
2. **Solo las que sube el cuidador.** Publicar solas las de los cuidados enseñaría animales y casas de clientes que no lo han pedido.
3. **Descripción opcional en cada foto.** Ayuda a quien no ve la foto y aclara qué es cada sitio.
4. **Si se retira una foto de la galería, la ficha sigue viéndose.** El problema desaparece con la foto y el cuidador no pierde
   solicitudes.

## Enmienda del 2026-12-17

Sale de la revisión de coherencia. El último criterio de «Cómo se mide» comparaba **visitas** que acaban en solicitud, pero la app no
cuenta visitas. Contarlas pide guardar un dato nuevo, y los robots de los buscadores lo falsearían. Se compara con las solicitudes, que
ya existen. No prueba que la galería sea la causa (quien la llena suele cuidar más su ficha), pero enseña si va a mejor. Aprobada
por el product owner el mismo día.

## Fuera de alcance

- Vídeos.
- Fotos de la mascota enviadas al dueño durante el cuidado.
- Revisar las fotos de forma automática antes de publicarlas.
- Galería del dueño o de sus mascotas.
- Cambiar el sitio de las valoraciones en la ficha: sigue en la 015 (T004).

## Nota de la 020

La 020 pone la primera foto de la casa en la tarjeta de búsqueda y arriba en la ficha, y cambia la gestión de la galería por una
cuadrícula: se toca una foto para describirla, moverla o quitarla. En la app, las fotos de la búsqueda se piden al acercarse.
