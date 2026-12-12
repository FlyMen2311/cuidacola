# Auditoría visual (T001)

Capturas hechas en el emulador de Android (1080×2400, unos 360 dp de ancho) el 2026-12-11, con
datos de prueba. Revisadas: inicio, acceso y registro, perfil, mis reservas, detalle de reserva con
pago, búsqueda, ficha del cuidador y formulario de reserva. **No revisadas aún:** chat, mascotas,
cuenta y valoraciones; se auditan al llegar a ellas en T006.

## Problemas que se repiten en todas las pantallas

1. **Título gigante en cada pantalla** (`Tu perfil`, `Mis reservas`, `Busca cuidador`,
   `Reservar con Vera`): ocupa 150–200 px y empuja el contenido. No orienta, repite lo que la
   persona ya sabe.
2. ~~Engranaje gris flotante.~~ **Corregido:** no es de la app, es el botón de herramientas de
   Expo Go y solo aparece al desarrollar. No hay nada que arreglar.
3. **Avatar sin respaldo.** Si la foto no carga, el avatar se quedaba como un círculo vacío. En las
   capturas pasaba por mis datos de prueba (una foto que no existía), pero el fallo es real: sin
   foto o con una imagen rota debe verse la inicial sobre un color propio.
4. **Ninguna señal de confianza** en búsqueda ni ficha: sin estrellas, sin número de reseñas,
   sin insignia de verificado, sin «pago protegido». La ficha solo dice «Sin valoraciones todavía».
5. **Botones y chips de un solo estilo.** Todo es un botón verde de ancho completo o una píldora.
   No hay jerarquía entre lo principal, lo secundario y lo destructivo.
6. **Sin navegación persistente.** Se llega a todo desde botones dentro del perfil.
7. **Etiquetas de formulario pequeñas y verdes** sobre campos de borde gris. Legibles, pero planas.

## Por pantalla

- **Inicio.** Lo mejor de la app: ilustración, marca y titular con carácter. Se conserva el
  espíritu. Falta un camino directo a buscar y la prueba de confianza bajo el titular.
- **Búsqueda.** El formulario (código postal, tipo, «Más filtros», «Buscar») ocupa más de media
  pantalla **antes** de ver ningún cuidador. «Muy cerca» no da una distancia. Cada resultado repite
  el avatar vacío y los precios en una línea. Debería arrancar con resultados y filtros
  plegados.
- **Ficha del cuidador.** Titular y avatar duplican el nombre; la ubicación es lo único junto al
  avatar. Los datos prácticos (animales, tamaño, simultáneos, días) están en una lista seca de
  etiqueta y valor. Falta foto grande, valoración, verificado y un botón de reserva siempre
  visible con el precio.
- **Formulario de reserva.** Es lo más sólido: calendario claro y pasos lógicos. Mejorable: el
  resumen del precio no se ve hasta el final, y la acción de confirmar debería quedar fija abajo.
- **Mis reservas.** Una tarjeta con avatar vacío, nombre y estado; con muchas reservas no se
  distinguirían las que necesitan acción. El estado «Aceptada» no dice qué toca hacer.
- **Detalle de reserva y pago.** Correcto y claro, pero largo: nombre y estado se repiten, la
  mascota ocupa una tarjeta entera y «Denunciar» y «Cancelar» se parecen a una acción normal.

## Consecuencias para T002

- Las 4 pantallas de muestra serán **inicio, resultados de búsqueda, ficha del cuidador y reserva
  con pago**, que son las que más pesan en la primera impresión y en la confianza.
- Lo primero que cambia es lo que más se nota y menos cuesta: título contenido, avatar con foto o
  inicial con color propio, valoración e insignias en tarjeta y ficha, y una barra de acción fija.
- La barra inferior de navegación y las transiciones se prueban en T002 antes de prometerlas, por
  los riesgos técnicos descritos en la spec.
