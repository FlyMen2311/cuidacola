# Sistema de diseño (propuesta)

**Idea**: cálido, tranquilo y de confianza. Mucho aire, fotos grandes de mascotas, pocas cosas por pantalla.

| Token   | Valor     | Uso                                         |
| ------- | --------- | ------------------------------------------- |
| forest  | `#1F6F54` | acción principal, marca                     |
| coral   | `#FF7A59` | acentos y celebración (nunca texto pequeño) |
| sun     | `#FFC857` | estrellas de valoración                     |
| cream   | `#FBF7F2` | fondo                                       |
| surface | `#FFFFFF` | tarjetas                                    |
| ink     | `#1F2A24` | texto                                       |
| muted   | `#5C6B63` | texto secundario                            |

- Espaciado en múltiplos de 4.
- Esquinas (`rounded-*`): `control` 12 px (avisos y bloques dentro de una tarjeta, fotos pequeñas), `field` 16 px (cuadros de
  texto y filas de opción), `card` 24 px (tarjetas, hojas y burbujas del chat) y `full` (botones, etiquetas, avatares). Fuera de
  la escala solo la casilla (6 px), el borde de arriba de la hoja en el móvil (28 px) y el confeti.
- Sombras (`shadow-*`): `card` para lo que descansa sobre el fondo, `lift` para lo que flota encima (menús, hojas, el enlace de
  salto, y una tarjeta al pasar el ratón o al elegirla) y `bar` para la barra inferior. Nada más proyecta sombra.
- Tipografía: Plus Jakarta Sans.
- Iconos Lucide. Animaciones cortas y con muelle, solo para orientar.
- Fuente de verdad: `packages/design-tokens/theme.css`.
- Navegación: Explorar · Reservas · Cuenta, abajo en el móvil y arriba en el ordenador. El chat vive dentro de cada reserva.
  Una persona puede ser dueña y cuidadora.
- Modo oscuro: previsto, no en el MVP.

Formularios: borde `line` `#849089` y errores `danger` `#B3261E`, con contraste AA.

## Marca, movimiento e ilustraciones

- **Marca**: una cola que se curva formando una «C». El trazo vive en
  `apps/app/src/components/brand/mark.ts`; los iconos se regeneran con `bash scripts/brand-icons.sh`.
- **Movimiento**: usar `components/motion.tsx`: `Rise`, `Pop`, `Float` y `PressableScale` para entrar y pulsar; `Unfold`
  (desplegar), `SlideUp` (hojas), `Movable` (cambiar de sitio) y `useGradual` (colores) para que se vea cambiar lo que cambia.
  Respeta «reducir movimiento». Todo lo que se mueve se mira en la web y en Android: lo que vale en uno puede fallar en el otro.
- **Ilustraciones**: dibujos propios en `components/illustrations/`, para la marca y los
  estados vacíos. Las personas se muestran con fotos reales.
- **Web pregenerada**: el primer render del navegador debe ser igual al generado. Los colores
  fuera de clases se piden con `useThemeColor`, y lo que dependa de la URL espera a
  `useHydrated`. Los componentes de terceros no admiten clases sin `withUniwind`.

## Pantallas simples (020)

Reglas que dejó la 020 y que siguen las pantallas nuevas:

- **Una acción por pantalla.** Un titular que dice en qué punto está la cosa y, como mucho, un botón principal. Lo demás se pliega
  (`Fold`) o va a una hoja (`Sheet`): el precio, las valoraciones, la ayuda.
- **La portada busca.** Qué necesitas, código postal y «Buscar cuidador», sin pasar por otra pantalla.
- **Las tarjetas enseñan la casa** cuando hay fotos; la foto se pide solo cuando la tarjeta está cerca, también en la app.
- **La cuenta es una lista de filas** (`Rows`, `Row`): cabe sin desplazarse en un móvil de 390 × 844. En el ordenador, quién eres en
  una tarjeta a la izquierda y las filas en una columna.
- **Se elige con el teclado**: lo que hace de radio, casilla, interruptor o pestaña responde a la barra espaciadora (`PressableScale`).
- **Sin huecos en el ordenador**: si una segunda columna no tiene nada que enseñar, no se pinta; la barra de arriba marca siempre la
  sección en la que estás.
