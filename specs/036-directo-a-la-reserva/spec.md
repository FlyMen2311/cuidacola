# Spec 036: Directo a la reserva

Estado: **aprobada el 2026-12-23** por el product owner, con su plan.
Depende de la 002 (identidad), la 003 (mascotas) y la 006 (reservas), en uso.

## Qué y para qué

Quien pulsa «Pedir reserva» sin haber entrado ya ha elegido cuidador, pero la app no lo tiene en cuenta. Si tiene cuenta, al entrar
vuelve a la ficha y tiene que pulsar otra vez. Si la crea, acaba en «Cuenta» y tiene que buscar de nuevo al cuidador.

Aparte, en «Mis mascotas» un nombre largo sale cortado con puntos suspensivos.

Visto el 2026-12-23 en el código y, lo del nombre, en la web en ordenador.

## Historias

### 1. Con cuenta, un paso menos (P1)

- **Dada** una persona sin sesión en la ficha de un cuidador, **cuando** pulsa «Pedir reserva» y entra, con contraseña o con
  Google, **entonces** llega a «Pedir reserva» con ese cuidador.
- **Dado** ese camino, **cuando** pulsa «Volver», **entonces** va a la ficha del cuidador, no a la pantalla de entrar.

### 2. Al crear la cuenta no se pierde al cuidador (P1)

- **Dada** una persona sin cuenta que pulsa «Pedir reserva», **cuando** la crea y confirma el correo en ese navegador,
  **entonces** completa su perfil y sigue en «Pedir reserva» con ese cuidador.
- **Dada** una persona que aún no tiene mascotas, **cuando** guarda la primera viniendo de una reserva, **entonces** puede volver
  a ella con un botón, sin buscar al cuidador.

### 3. Nombres enteros (P2)

- **Dada** una mascota con un nombre largo, **cuando** se abre «Mis mascotas», **entonces** el nombre ocupa las líneas que
  necesite y se lee entero.

## Reglas

- FR-001 Solo se vuelve a direcciones de la propia app, como hoy: un enlace manipulado no lleva a otra web.
- FR-002 Entrar o crear la cuenta no pide ninguna reserva: siempre la envía la persona.
- FR-003 Quien resulta ser ese mismo cuidador va a su ficha, porque no puede reservarse a sí mismo.
- FR-004 Quien crea la cuenta sin venir de un cuidador sigue el camino de siempre.
- FR-005 La dirección solo lleva a qué cuidador se iba, ningún dato de la persona.

## Fuera de alcance

- Guardar las fechas o el mensaje de una reserva a medias.
- Seguir en otro aparato: si el correo se confirma en el móvil y se empezó en el ordenador, se sigue donde se confirma.
- Los nombres cortados en otras pantallas.

## Cómo sabremos que funciona

- SC-001 Con cuenta y mascota, de «Pedir reserva» al formulario solo hay que entrar: ninguna pulsación más.
- SC-002 Quien crea la cuenta llega al formulario del mismo cuidador sin pasar por la búsqueda.
