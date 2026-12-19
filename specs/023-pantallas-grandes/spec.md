# Spec 023: La web en pantallas grandes

Estado: **borrador**, pendiente del product owner (preguntas al final).
Depende de la 014 (web de escritorio), la 015 (pulido visual) y la 020 (pantallas más simples), todas en uso.
Responde a la pregunta del product owner del 2026-12-17: «¿la web sigue dejando huecos vacíos?».

## Qué y para qué

Medido el 2026-12-19 a 1920 × 1080, con la web de `main`:

- **Cada pantalla tiene su propio ancho y su propio centro.** La barra de arriba ocupa de 352 a 1568 px. La cuenta va de 544 a
  1376, «Editar perfil» y «Mis datos» de 692 a 1228, pedir una reserva de 500 a 1440 y la portada de 440 a 1480. Ninguna empieza
  donde empieza el logo, así que al pasar de una pantalla a otra el contenido salta de sitio.
- **Las páginas de la cuenta son una columna estrecha en medio de una pantalla vacía.** Perfil, mascotas, mis datos y personas
  bloqueadas ocupan 536 px de 1920. Además pierden la lista de la cuenta: para ir de una a otra hay que volver atrás.

Reservas ya resuelve esto bien en el ordenador: la lista a la izquierda y la reserva abierta a la derecha. La cuenta debería
funcionar igual.

En el móvil no cambia nada: allí una pantalla por vez es lo correcto.

## Historias

### 1. La cuenta en el ordenador, como Reservas (P1)

Como persona que usa Cuidacola en un ordenador, quiero ver el menú de mi cuenta mientras cambio algo, para pasar de mi perfil a
mis mascotas o a mis datos sin volver atrás.

**Aceptación:**

1. **Dado** un ordenador (desde 1024 px de ancho), **cuando** abro «Cuenta», **entonces** veo a la izquierda mi tarjeta y el menú
   de la cuenta, y a la derecha la primera sección («Editar perfil»), como Reservas abre la más reciente.
2. **Dado** que estoy en una sección, **cuando** elijo otra en el menú, **entonces** cambia solo la parte derecha, el menú marca la
   sección en la que estoy y la dirección de la página cambia, así que se puede compartir o volver con el botón del navegador.
3. **Dado** que abro directamente la dirección de una sección (`/pets`, `/data`, …), **entonces** la veo dentro del mismo panel,
   con el menú a la izquierda.
4. **Dado** un móvil, **entonces** todo sigue como hoy: la lista de la cuenta y cada sección en su pantalla, con su flecha atrás.

### 2. Todo empieza donde empieza el logo (P2)

Como persona que usa Cuidacola en un ordenador, quiero que el contenido no salte de sitio al cambiar de pantalla.

**Aceptación:**

1. **Dado** un ordenador, **cuando** abro cuenta, reservas, pedir una reserva o la ficha de un cuidador, **entonces** el borde
   izquierdo del contenido coincide con el del logo y el derecho con el último botón de la barra, a 1280, 1440, 1920 y 2560 px.
2. Las pantallas de una sola cosa sin barra (entrar, crear cuenta, despedida, revisión de una suspensión) siguen centradas como
   hoy: no tienen barra con la que alinearse.

## Reglas

- R1. Solo cambia la web desde 1024 px. El móvil, la app instalada y el panel de administración no cambian.
- R2. El menú de la cuenta en el ordenador es el mismo que la lista del móvil: mismas secciones, mismo orden, mismos textos. La
  persona cuidadora ve también las suyas (oferta, galería), como hoy.
- R3. Un formulario no se estira: su columna de lectura sigue teniendo como mucho el ancho de hoy (576 px), dentro de la parte
  derecha.
- R4. Ninguna pantalla tiene desplazamiento lateral a ningún ancho, ni con el texto al 200 %.
- R5. Se maneja entero con el teclado: el menú es una lista de enlaces y la sección elegida se anuncia como la actual.

## Cómo se mide

- Un recorrido de navegador en escritorio: entrar en la cuenta, pasar por perfil, mascotas y mis datos desde el menú sin volver
  atrás, y comprobar que la dirección cambia y que el botón atrás del navegador vuelve a la sección anterior.
- Una prueba que mide el borde izquierdo y derecho del contenido frente al de la barra en las pantallas de la historia 2, a los
  cuatro anchos.
- Auditoría de accesibilidad (axe, WCAG 2.1 A y AA) sin fallos en las pantallas cambiadas, en móvil y escritorio.
- Capturas antes y después a 1280, 1920 y 2560 px, que aprueba el product owner antes de integrar.

## Casos límite

- Entre 1024 y 1280 px: el menú se estrecha pero no se oculta; los textos largos («Personas bloqueadas») pasan a dos líneas.
- Una sección con algo a medio escribir: cambiar de sección desde el menú pierde lo escrito igual que hoy al volver atrás. Si
  hoy se avisa, se sigue avisando.
- Quien no tiene sesión y abre `/pets`: va a entrar, como hoy.
- Cerrar sesión desde el menú sigue pidiendo lo mismo que hoy.

## Fuera de alcance

- El móvil y la app instalada.
- El panel de administración (tiene su propio diseño de lista y detalle).
- Rediseñar la portada o la búsqueda: solo se alinean si la historia 2 lo pide.
- Modo oscuro.

## Comparación (principio XII)

Queda para el plan: mirar cómo resuelven la cuenta en el ordenador Rover y Gudog, y quedarnos con lo que lo haga más simple.

## Preguntas para el product owner

1. **La cuenta en el ordenador.** A) Panel con el menú a la izquierda, como Reservas (recomendado). B) Dejarla como está y solo
   ensanchar las columnas. C) Otra idea.
2. **La portada.** A) Se queda como está: su diseño de marca no tiene que alinearse con la barra (recomendado). B) También se
   alinea al borde del logo.
3. **Muestras.** A) Antes de programar, te enseño capturas de una maqueta para que las apruebes (recomendado, como pedía el plan
   de la 013). B) Se programa directamente y apruebas el resultado.
