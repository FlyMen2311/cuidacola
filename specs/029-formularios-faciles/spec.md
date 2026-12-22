# Spec 029: Formularios que ayudan

Estado: **pendiente de aprobación** del product owner.
Depende de la 026 (formularios del móvil), en uso.
Responde al product owner del 2026-12-22: «mejorar diseño en lo que ves que va a ser mejor […] quédate con que para usuario debe
ser fácil».

## Qué y para qué

En «Tu oferta», una mascota y «Editar perfil», el botón de guardar está al final y lo que falla puede quedar arriba, fuera de la
vista: al pulsar, parece que no pasa nada. Además, el código postal de la portada y de la búsqueda y el municipio del perfil se
escriben siempre a mano, y un lector de pantalla no une un campo con su ayuda ni con su error.

## Historias

### 1. Saber qué falta al guardar (P1)

- **Dado** un formulario con algo mal, **cuando** pulso guardar, **entonces** voy al primer campo que falla, y junto al botón sale
  «Revisa lo que está en rojo.».
- **Cuando** lo corrijo todo, **entonces** ese aviso desaparece.
- **Dado** un lector de pantalla, **entonces** la ayuda o el error se leen con su campo, y el campo consta como no válido.

### 2. Escribir menos (P2)

- **Dado** un navegador o un teléfono con mi dirección guardada, **entonces** puede rellenar el código postal en la portada y en la
  búsqueda, y el municipio en el perfil.

### 3. Tarjetas con el mismo margen (P3)

- **Dado** «Editar perfil» en el móvil, **entonces** el texto de la tarjeta de la foto empieza donde empieza el de la tarjeta de los
  datos.

## Reglas

- No cambia qué datos se piden, cuáles son obligatorios ni qué se guarda.
- Vale para la web y la app, en el móvil y en el ordenador.

## Cómo se mide

- **SC-1:** una prueba de navegador, en móvil y en ordenador, por cada historia.
- **SC-2:** axe sin fallos con un error a la vista, y todas las pruebas de navegador pasan.
- **SC-3:** visto en Android: las tres pantallas con un error.

## Casos límite

- Falla una elección (qué animal, qué días) y no un texto: se lleva a esa elección.
- Fallan varios campos: se va al primero; los demás siguen en rojo.

## Fuera de alcance

- Entrar, crear cuenta y los formularios del panel de administración: son cortos y su botón queda junto a los campos.

## Lo que ya entró sin spec

El 2026-12-22 entraron cinco PR con «Sin spec» que sí cambian algo a la vista, y `docs/git.md` reserva esa etiqueta para lo que no
cambia nada para nadie. Quedan aquí apuntadas para que el product owner las dé por buenas o pida deshacerlas:

- **#262:** la pantalla de mascotas se llama «Mis mascotas», como su menú.
- **#263:** los servicios de la oferta van en una sola tarjeta y los días tienen otra forma.
- **#264:** la letra de la marca desde el primer momento, la cara del cuidador debajo de las fotos en el ordenador y el total de una
  reserva junto a su estado.
- **#265:** títulos de la cuenta más grandes en el ordenador, iconos en «Mis datos» en el móvil y la edad de la mascota en su línea.
- **#266:** «Reintentar» cuando una pantalla no carga, y un solo marco en «Tu oferta» y la mascota mientras cargan.
