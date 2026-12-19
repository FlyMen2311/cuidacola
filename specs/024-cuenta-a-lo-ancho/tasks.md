# Tareas de la spec 024: La cuenta a lo ancho

Una PR por tarea, en este orden, con `pnpm check` en verde y la prueba escrita antes del código (principio IV). Las decisiones
(D1–D13) están en `plan.md`. Rutas relativas a `apps/app/src/`.

## Base

- [x] T001 El marco (D1) y las opciones `columns` (D2) y `side` (D3) en `components/page.tsx` y `components/screen.tsx`. Primero,
      en `e2e/tests/wide-screens.spec.js`, que mascotas, perfil, mis datos y bloqueadas acaben donde acaba la barra a 1280, 1440,
      1920 y 2560 px, y verlo fallar. Sin cambiar todavía ninguna pantalla más que su opción.

## Historia 1: Mis mascotas (P1)

- [x] T002 [US1] La tarjeta (D4) en `features/pets/pet-card.tsx` y «Añadir mascota» (D7) en `features/pets/add-pet-card.tsx`;
      `app/pets.tsx` con `columns`. Prueba: con dos mascotas a 1440 px, las dos y «Añadir mascota» en la misma fila y con el mismo
      ancho (SC-2); la línea de cuidados en móvil y ordenador; «Añadir mascota» lleva a `/pet`.

## Historia 2: Un formulario enseña cómo quedará (P1)

- [x] T003 [US2] El perfil con «Así te ven los demás» como `side` (D6). Prueba: a 1440 px la tarjeta está a la derecha del
      formulario y sigue a la vista al bajar; a 1100 px, encima; en el móvil, donde estaba.
- [x] T004 [US2] Añadir o editar una mascota rediseñada (D5) en `app/pet.tsx`, con la vista previa en
      `features/pets/pet-preview.tsx`. Prueba: al escribir el nombre, la vista previa cambia (SC-3); al escribir el año, sale la
      edad; se elige la especie con su casilla y el teclado; la vista previa está oculta a los lectores de pantalla; al editar, la
      foto y sus botones están con ella; «Cancelar» vuelve a «Mis mascotas».

## Historia 3: Nada acaba a medias (P2)

- [x] T005 [US3] Mis datos (D8) y personas bloqueadas (D9, D12). Prueba: a 1440 px las dos tarjetas de mis datos en una fila;
      bloqueadas con la fecha; vacía, el aviso a todo el ancho.

## Historia 4: La oferta y las fotos del cuidador (P2)

- [x] T006 [US4] La oferta con su vista previa (D10). Prueba: al cambiar el precio, la tarjeta de la búsqueda cambia; en el
      ordenador no está la tarjeta de la galería y en el móvil sí.
- [ ] T007 [US4] Las fotos de la casa (D11). Prueba: sin fotos se ven 8 huecos; al subir una, ocupa el primero.

## Historia 5: Las pantallas sueltas (P3)

- [ ] T008 [US5] Pedir una revisión y cuenta borrada (D13). Prueba: la revisión empieza en el borde del logo a 1280–2560 px; la
      cuenta borrada no tiene botón de volver y «Crear otra cuenta» lleva al registro.

## Cierre

- [ ] T009 Capturas a 1280, 1440 y 1920 px en la página de la maqueta, sección «Resultado»; recorrido completo de navegador en
      móvil y ordenador; axe sin fallos (SC-4); `docs/diseno.md`, roadmap y `HANDOFF.md`.
