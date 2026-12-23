# Tareas de la spec 023: La web en pantallas grandes

Una PR por tarea, en este orden, con `pnpm check` en verde y la prueba escrita antes del código (principio IV).
Las decisiones (D1–D8) están en `plan.md`. Rutas relativas a `apps/app/src/`.

## Antes de programar

- [x] T001 Maqueta a 1920 px de la cuenta en el ordenador («Editar perfil» y «Mis mascotas» abiertos) y de pedir una reserva
      alineada con la barra; el product owner la aprueba, y con ella el plan y estas tareas (decisión 3).

## Historia 1: la cuenta en el ordenador (P1)

- [x] T002 El menú de la cuenta sale a `features/account/menu.tsx` (D3) y `Row` gana `current` (D4); la cuenta del móvil lo usa sin
      cambiar nada en pantalla. Los recorridos de `e2e/tests/account.spec.js` siguen pasando.
- [x] T003 El formulario del perfil sale a `features/profile/profile-form.tsx` (D5), sin cambios de comportamiento.
- [x] T004 [US1] `AccountFrame` en `features/account/frame.tsx` y la opción `account` de `components/page.tsx` (D2, D6, D8); las
      secciones `/profile`, `/pets`, `/pet`, `/data`, `/blocked`, `/sitter` y `/gallery` la usan, y `/account` en el ordenador abre
      el perfil. Antes, `e2e/tests/account-desktop.spec.js` (solo escritorio): entrar en la cuenta, pasar por perfil, mascotas y mis
      datos desde el menú, ver `aria-current` en la actual, que la dirección cambia y que atrás del navegador vuelve; axe sin fallos.

## Historia 2: todo empieza donde empieza el logo (P2)

- [x] T005 [US2] `Page` con `aside` a `lg:max-w-page` y el relleno de la barra (D7). Antes, una prueba en
      `e2e/tests/wide-screens.spec.js` que mide los bordes del contenido frente a los de la barra en cuenta, reservas, pedir una
      reserva y la ficha de un cuidador, a 1280, 1440, 1920 y 2560 px, y que no hay desplazamiento lateral (R4).

## Cierre

- [x] T006 Capturas antes y después a 1280, 1920 y 2560 px para el product owner; recorrido completo de navegador en móvil y
      escritorio; `docs/diseno.md` describe el marco de la cuenta; roadmap y `HANDOFF.md`.
      Hecho el 2026-12-19: capturas de la web a 1280, 1920 y 2560 px en la página de la maqueta
      (https://claude.ai/artifact/VgQCafCWW3tTa4mmzfszVD, sección «Resultado»); el «antes» es la parte «Hoy» de la maqueta. Recorrido
      completo de navegador: 84 pasan.
