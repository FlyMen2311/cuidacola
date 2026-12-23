# Spec 030: Un panel que aprovecha la pantalla

Estado: **aprobada el 2026-12-22** por el product owner, con su plan.
Depende de la 011, la 017 y la 018 (el panel del equipo) y de la 025 (botones y títulos en el ordenador), en uso.

## Qué y para qué

El panel es donde el equipo resuelve disputas, denuncias, valoraciones, fichas y revisiones. Repasadas sus once pantallas el
2026-12-22, están completas, pero a 1280 px las cinco pestañas se parten en tres filas y empujan la lista hacia abajo, y a la
derecha del caso queda vacía una franja de unos 240 px. Además, dos listas no se leen en voz alta como están escritas: las
revisiones del panel, donde solo se oye el nombre, y los cuidadores que se proponen cuando alguien cancela, donde no se oye la
nota ni si cuesta más o menos.

## Historias

### 1. Ver más de un vistazo (P2)

- **Dado** el panel a 1280 px o más, **entonces** las cinco pestañas van en una sola fila, encima de la lista y del caso.
- **Dado** un caso abierto, **entonces** llega hasta el final de la barra, como el resto de la app.
- **Dada** una decisión, **entonces** su botón mide lo que su texto, como en los demás formularios del ordenador.

### 2. Oír lo mismo que se ve (P1)

- **Dada** la lista de revisiones, **cuando** la recorro con un lector de pantalla, **entonces** oigo el nombre, la ciudad y la
  fecha de cada una.
- **Dados** los cuidadores propuestos tras una cancelación, **entonces** oigo también la ciudad, la nota y la diferencia de precio.

## Reglas

- FR-001 No cambia qué se puede decidir, ni quién, ni lo que se guarda.
- FR-002 Cada pestaña lleva a la misma dirección que hoy.
- FR-003 El panel sigue siendo solo para el ordenador; en el móvil se ve el mismo aviso que hoy.

## Fuera de alcance

- Buscar, filtrar u ordenar las listas del panel.
- El aspecto de los cuidadores propuestos: solo cambia lo que se oye.

## Cómo sabremos que funciona

- SC-001 A 1280, 1440 y 1920 px, las pestañas ocupan una fila y el caso acaba donde acaba la barra.
- SC-002 El revisor de accesibilidad no encuentra fallos en ninguna de las once pantallas del panel.
