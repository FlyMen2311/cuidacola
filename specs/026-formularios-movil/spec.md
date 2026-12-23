# Spec 026: Formularios del móvil

Estado: **aprobada el 2026-12-21** por el product owner («si»), con su maqueta de antes y después
(https://claude.ai/artifact/F8ZMDWepWNtEsoyhdJLBsV).
Depende de la 024 (la cuenta a lo ancho) y la 025 (acabado), en uso.
Responde al product owner del 2026-12-21: «sigue con todo lo que queda pendiente, asegúrate de que ninguna pantalla se vea
incompleta y ve mejorando el diseño».

## Qué y para qué

La revisión del 2026-12-21, pantalla por pantalla en el móvil (390 px) y en el ordenador (1440 px), encontró que los
formularios de la cuenta se ven más pobres en el móvil que en el ordenador. La 024 les dio en el ordenador tarjetas por
partes y la especie elegida por su dibujo, y prometió no tocar el móvil. En el móvil siguen siendo campos sueltos sobre el
fondo y la especie se elige con tres botones de solo texto. Quien usa la app en el teléfono, que será la mayoría, ve la
versión más pobre.

## Historias

### 1. Añadir o editar una mascota se ve igual de cuidado en el móvil (P1)

- **Dado** el formulario de una mascota en el móvil, **entonces** va en una tarjeta en dos partes, «Quién es» y «Lo que tiene
  que saber el cuidador», como en el ordenador.
- **Dado** que eliges qué es, **entonces** lo eliges por su dibujo (perro, gato, otro), y el tamaño con el selector de tres
  partes.
- **Dado** que escribes el año de nacimiento, **entonces** al lado sale la edad («5 años»).
- **Dado** que editas una mascota, **entonces** su foto y sus botones van encima de la tarjeta.

### 2. Tu oferta va por partes también en el móvil (P1)

- **Dado** «Tu oferta» en el móvil, **entonces** cada parte («Quién eres», «Servicios y precios», «Qué animales y cuántos»,
  «Cuándo puedes») va en su tarjeta, como en el ordenador. Las fotos de tu casa siguen arriba, en su tarjeta.

### 3. Editar perfil va en una tarjeta por partes, en el móvil y en el ordenador (P2)

- **Dado** «Editar perfil», **entonces** los datos van en una tarjeta en tres partes: «Quién eres» (nombre y apellidos), «Dónde
  estás» (código postal y municipio) y «Contacto» (teléfono), con «Guardar» al final, del ancho de su texto.
- **Dado** una cuenta nueva que completa su perfil por primera vez, **entonces** no cambia nada.

## Reglas

- Lo que se ve en el móvil sale de las mismas piezas que en el ordenador; solo cambia lo que va al lado (la vista previa, que
  en el móvil no cabe).
- En el ordenador solo cambia «Editar perfil» (historia 3).
- Los botones de guardar y cancelar siguen al final de la tarjeta, del ancho de su texto.

## Cómo se mide

- **SC-1:** capturas de antes y después a 390 px en la página de la maqueta.
- **SC-2:** una prueba de navegador en el móvil comprueba la tarjeta «Quién es», la especie por su dibujo, las partes de la
  oferta en tarjetas y las tres partes del perfil; falla antes del cambio.
- **SC-3:** axe sin fallos en las tres pantallas; todas las pruebas de navegador pasan.

## Casos límite

- Un gato u otra especie: no sale el tamaño, como hoy.
- Sin año de nacimiento: no sale la edad.

## Fuera de alcance

- La vista previa al lado en el móvil (no cabe; en el ordenador sigue).
- Completar el perfil de una cuenta nueva: sigue como hoy.

## Comparación (principio XII)

Rover y Airbnb agrupan sus formularios del móvil en bloques con título. La app ya lo hace en el ordenador; esta spec lo lleva
al móvil.
