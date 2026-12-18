# Spec 015: Pulido visual (web y app)

Estado: **aprobada por la persona responsable del producto** («hazlo lo mejor posible, nuestra app debe
verse como una app cara y no como un MVP», 2026-12-12). Continúa la 013 (rediseño) y la 014 (web de
escritorio), que dejaron pantallas sin componer y un defecto que lo estropeaba todo.

## Qué queremos

Que Cuidacola se perciba como un producto de pago bien hecho, en móvil y en escritorio: coherente,
tranquilo, con carácter y rápido. «Simple» sigue mandando: se quita ruido antes de añadir adorno.

## Auditoría de partida (2026-12-12, capturas a 1440 px y en un Pixel de Android)

1. **La tipografía de marca no cargaba en la web** (404: los ficheros cuelgan de `.pnpm` y el servidor
   ignoraba las carpetas con punto). Todo el texto caía a una serif del sistema. Arreglado y con prueba.
2. **Entrada (acceso, registro, recuperar)**: en escritorio era una columna de móvil (470 px) flotando en
   una pantalla de 1440. Arreglado: panel de marca y formulario a medias.
3. **Búsqueda en escritorio**: el mapa ocupa poco ancho y deja un hueco a la derecha; las tarjetas dejan
   mucho aire y poca información. (Los cuadrados de color plano de las capturas son fotos de prueba de
   un solo color de los datos de ejemplo, no una foto rota: el avatar ya cae a las iniciales.)
4. **Ficha del cuidador**: columna estrecha con media pantalla vacía; sin galería, sin reseñas a la vista.
5. **Portada**: la mitad verde queda vacía a 1440 px.
6. **Falta una escala**: tamaños de texto pequeños (12–13 px) en lo secundario, sombras y radios sin
   sistema, estados de foco y de ratón solo en parte.
7. **Móvil**: pendiente de repasar pantalla a pantalla con el mismo criterio.

## Criterio de calidad (medible)

- **Tipografía**: la fuente de marca se dibuja en todas las pantallas (prueba de navegador); escala
  definida (display, titular, título, cuerpo, apoyo) con un mínimo de 14 px para texto que se lee.
- **Composición**: cada pantalla tiene una versión pensada para móvil, tableta y escritorio, sin
  columnas flotando en vacío ni desplazamiento horizontal.
- **Imágenes**: ninguna imagen rota. Con foto, se ve nítida y sin saltos (marcador de carga con color
  medio y aparición suave); sin foto o con foto que falla, iniciales con el color de la persona (ya
  funciona; falta la aparición suave).
- **Movimiento**: entradas escalonadas, transiciones de 150–350 ms, respuesta al toque y al ratón;
  todo se apaga con «reducir movimiento». Nada bloquea ni se mueve sin motivo.
- **Estados**: cargando (esqueletos con la forma real), vacío, error y éxito cuidados en cada pantalla.
- **Accesibilidad**: contraste AA, objetivos de 48 dp, foco visible, lector de pantalla.
- **Rendimiento**: sin saltos de diseño (CLS < 0,1) y 60 fps en un móvil de gama media.
- **Prueba visual**: cada tarea se revisa renderizada en 390 px y 1440 px (y en el emulador) antes de
  darla por buena, con capturas de antes y después.

## Qué no cambia

Funcionalidad, rutas y textos. La marca (nombre, logotipo, colores) se mantiene.

## Decisiones abiertas

1. **Modo oscuro**: no está en la 013. ¿Lo añadimos? Mi recomendación: sí, después de cerrar el claro.
2. **Fotografía real**: el producto gana mucho con fotos de cuidadores y mascotas de calidad. Mientras no
   haya, las ilustraciones hacen de marca.

## Nota de la 020

La 020 añade movimiento a lo que cambia (desplegar, hojas, mover fotos, colores), siempre con «reducir movimiento», y lo comprueba
en la web y en Android.
