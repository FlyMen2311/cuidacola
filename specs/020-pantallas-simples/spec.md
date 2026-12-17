# Spec 020: Pantallas más simples

Estado: **aprobada el 2026-12-17** por el product owner, con las tres decisiones recomendadas del final. Plan aprobado el mismo día.
Enmienda del 2026-12-17: pantallas vacías y monitores grandes (FR-013), tras verlas el product owner en un monitor grande.
Enmienda del plan tras la revisión de coherencia (2026-12-17), aprobada por el product owner el mismo día: el código postal no va en la dirección, se añade una
revisión de seguridad (T011b) y la T009 va después de la T007.
Enmienda del 2026-12-17: animaciones en los cambios (FR-014), pedida por el product owner.
Continúa la 013 (rediseño), la 014 (web de escritorio) y la 015 (pulido), y aprovecha la galería de la 019.

## Qué y para qué

El product owner pidió revisar si la interfaz es la mejor posible: «algo guapo pero a su vez simple». Se han visto todas las pantallas
de dueño y de cuidador en la web, a 390 y a 1280 px, y las principales en la app de Android, en un móvil virtual (2026-12-17). La app
instalada se ve igual que la web en el móvil. No se ha visto en un iPhone.

**Conclusión: no hace falta otro rediseño.** Los colores, la letra, los dibujos y los componentes se ven cuidados y coherentes, y
cambiarlos costaría mucho sin ganar nada. El problema es otro: en varias pantallas **todo pesa igual**. Hay demasiadas cajas, botones
y avisos a la vez, y lo importante no destaca. Esta spec quita y ordena; casi no añade.

## Lo que se ha visto

| Pantalla            | Problema                                                                                                                                                        |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Portada             | No se puede buscar desde ella: hay que pulsar y llegar a un formulario. «Cuidadores cerca de ti» sale dos veces. En escritorio, el dibujo ocupa más de la mitad |
| Resultados          | Todas las tarjetas se parecen: cara, «Nuevo», servicio y precio. No se ve la casa ni se dice por qué es el precio (¿noche, paseo?)                              |
| Ficha               | Lo primero es una franja verde con la cara; la casa y el precio quedan debajo. «Denunciar» aparece hasta tres veces                                             |
| Mis reservas        | Una lista seguida: no separa lo que pide una respuesta, lo que viene y lo que ya pasó                                                                           |
| Reserva terminada   | Cinco cajas, dos columnas de valoraciones, tres «Denunciar», un formulario y «Bloquear», todo abierto a la vez                                                  |
| Cuenta              | Cuatro cajas con un botón cada una y tres enlaces sueltos. Parece un panel, no unos ajustes                                                                     |
| Oferta del cuidador | Tres campos de precio aunque solo ofrezca uno, con la misma ayuda repetida, y el domingo cae solo a otra línea                                                  |
| App de Android      | La hora y la batería salen oscuras sobre la cabecera verde (portada, ficha, editar perfil) y casi no se leen                                                    |
| Fotos de la casa    | Cada foto ocupa media pantalla con su campo y sus dos flechas; con ocho hay que bajar mucho                                                                     |

## Cómo quedaría

Maqueta de seis pantallas en el móvil, con los colores y la letra de la app. Los nombres, precios y casas son de ejemplo. Orienta, no
obliga al píxel; el escritorio se compone en el plan con la misma idea.

![Maqueta de portada, resultados, ficha, reservas, reserva terminada y cuenta](maqueta.png)

## Qué hace la competencia

- **Rover** tiene el buscador en la portada: servicio, dirección y «Busca».
- **Gudog** también: un campo y «Buscar». Algunas de sus fichas enseñan un calendario de disponibilidad.
- Visto en sus portadas públicas, en tamaño móvil, el 2026-12-17. Sin crear cuenta ni probar el resto.

## Historias

### 1. Buscar desde la portada (P1)

1. **Dado** que abro Cuidacola sin cuenta, **entonces** puedo escribir mi código postal, elegir qué necesito y buscar, sin pasar por otra
   pantalla.
2. **Cuando** busco, **entonces** llego a los resultados con lo que puse, sin volver a escribirlo.
3. **Cuando** el código postal no vale, **entonces** se me dice allí mismo.
4. **Entonces** «Entrar» y «Hazte cuidador» siguen a la vista, con menos peso que el buscador.

### 2. Elegir comparando casas (P1)

1. **Dado** un cuidador con galería, **entonces** su tarjeta enseña la primera foto de su casa, con su cara encima, más pequeña.
2. **Dado** un cuidador sin galería, **entonces** su tarjeta enseña su cara como hoy, sin hueco ni aviso.
3. **Entonces** el precio dice por qué es: «9,50 € el paseo», «25 € la noche».
4. **Cuando** abro la ficha, **entonces** veo sin bajar el nombre, la valoración, el precio y la primera foto de la casa.

### 3. Saber qué me toca en mis reservas (P1)

1. **Entonces** mis reservas salen en tres grupos: **Te toca a ti**, **Próximas** y **Anteriores**. Un grupo vacío no aparece.
   Me toca cuando tengo que pagar, aceptar o rechazar, o contestar a una disputa. Lo que espera a la otra persona va en «Próximas».
   Si me tocan varias, solo la primera lleva el botón; las demás se resuelven al abrirlas.
2. **Cuando** abro una reserva, **entonces** lo primero es su estado en una frase y **una sola acción principal**: pagar, aceptar,
   escribir o valorar, según el momento.
3. **Dada** una reserva, **entonces** con quién, qué, cuándo, para quién y cuánto caben en una sola caja.
4. **Entonces** cancelar, denunciar, bloquear y avisar de un problema están juntos en «Ayuda con esta reserva», a un toque.

### 4. Encontrar mis ajustes (P2)

1. **Cuando** abro Cuenta, **entonces** veo mi cara y mi nombre y una lista de filas con icono: perfil, mascotas, fotos de mi casa y oferta
   si cuido, mis datos, personas bloqueadas.
2. **Entonces** la foto se cambia y se quita desde «Editar perfil», y cerrar sesión queda al final.

### 5. Preparar mi ficha sin cansarme (P2)

1. **Cuando** edito mi oferta, **entonces** activo los servicios que doy y solo esos piden precio.
2. **Cuando** ordeno mis fotos, **entonces** las veo todas juntas en una cuadrícula, y al tocar una puedo describirla, moverla o quitarla.

## Requisitos

- FR-001 Se conservan la marca, los colores, la letra, los dibujos y los iconos. Lo nuevo se hace con los componentes que ya hay.
- FR-002 Cada pantalla tiene como mucho **un botón principal** a la vista.
- FR-003 No desaparece ninguna función. Cancelar, denunciar, bloquear, descargar los datos y borrar la cuenta quedan **como mucho a dos toques**
  desde su pantalla, y con el mismo texto o uno más claro.
- FR-004 Quien no ha entrado en su cuenta puede denunciar una ficha y cada valoración igual que hoy.
- FR-005 Una tarjeta de la búsqueda solo enseña fotos que ya son públicas en la ficha. Si el equipo retira esa foto, la tarjeta enseña la
  siguiente o la cara.
- FR-006 Tener fotos no cambia el orden de los resultados (019 FR-015).
- FR-007 Antes de pedir una reserva y antes de pagar se siguen viendo el total, las condiciones de cancelación y que el pago queda
  retenido.
- FR-008 La web y la app enseñan lo mismo. En escritorio se aprovecha el ancho (014), y en el móvil todo se usa con una mano.
- FR-009 Contraste AA, controles de 44 px o más, uso con teclado y con lector de pantalla, y respeto a «reducir movimiento».
- FR-010 En la app, la hora y la batería del móvil se leen bien sobre cualquier cabecera.
- FR-011 La portada y la ficha se siguen leyendo sin JavaScript, para buscadores y conexiones lentas.
- FR-012 No cambia ninguna regla de reservas, precios, pagos, cancelaciones, moderación ni privacidad.
- FR-013 En escritorio, la segunda columna solo existe si tiene algo que enseñar. Sin reservas, o antes de buscar, hay una sola columna
  centrada con qué hacer ahora. Ningún texto pide elegir de una lista vacía. En monitores de 1920 y 2560 px el contenido de la portada no
  se va a un borde. Hoy Reservas y Explorar enseñan ahí un panel vacío de arriba abajo, y parece que falta algo.
- FR-014 Lo que cambia se ve cambiar: una hoja sube, una línea se despliega, un interruptor se desliza y una foto va a su sitio. Cada
  cambio dura alrededor de un cuarto de segundo y nunca hay que esperarlo para seguir. Con «reducir movimiento» el cambio es inmediato, y la
  primera carga no se retrasa.

## Cómo se mide

- De la portada a los resultados: **una pantalla y una pulsación de «Buscar»** (hoy, dos pantallas y dos botones).
- La reserva terminada ocupa **la mitad de alto** que hoy en un móvil de 390 px (hoy, unos 1.700 px en la de ejemplo).
- La cuenta cabe **sin desplazarse** en un móvil de 390 × 844 px (hoy, 1.044 px de dueño y 1.160 de cuidador).
- Cinco personas que no conocen la app encuentran cuidador y envían una solicitud **sin ayuda en menos de 3 minutos**.
- La ficha sigue enseñando nombre, precio y primera foto en **menos de 2,5 segundos** con 4G (019), y la búsqueda no tarda más que hoy.
- Todos los recorridos automáticos y la revisión de accesibilidad siguen en verde.

## Casos límite

- **Nombre o ciudad muy largos:** se cortan o pasan de línea sin tapar el precio.
- **Letra grande del sistema:** nada se solapa; las filas crecen.
- **Reserva con una disputa abierta o esperando el pago:** eso es lo primero, por delante de escribir o valorar.
- **Cuidador suspendido o con la ficha oculta:** el aviso sigue arriba del todo en Cuenta.
- **Sin reservas:** se mantiene la invitación a buscar.

## Fuera de alcance

- Buscar por fechas. Hoy la búsqueda no las pide y solo se sabe si alguien está libre al reservar. Cambia las reglas de búsqueda: merece
  su propia spec, justo después de esta.
- El panel del equipo, que se usa solo en escritorio y funciona.
- Modo oscuro, otros idiomas y cambiar la marca.
- Fotos de stock en la portada: prometerían casas y personas que no son de Cuidacola.

## Decisiones del product owner (2026-12-17)

1. **Conservar el estilo y simplificar**, en lugar de rediseñar desde cero. Desde cero retrasa el lanzamiento y pone en riesgo lo que ya
   está probado.
2. **La casa primero en la tarjeta cuando hay fotos**, en lugar de seguir con la cara primero. Enseñar la casa ayuda a comparar y anima a
   subir fotos; a cambio, la 019 dejó dicho que la tarjeta no cambiaba, y esta spec lo amplía.
3. **«Denunciar» dentro de un menú de tres puntos** en cada valoración, en lugar de siempre escrito. El menú limpia mucho la ficha y deja
   la denuncia a dos toques.
