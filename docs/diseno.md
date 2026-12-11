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

- Espaciado en múltiplos de 4. Radios: 12 (controles), 24 (tarjetas), píldora (botones).
- Tipografía: Plus Jakarta Sans.
- Iconos Lucide. Animaciones cortas y con muelle, solo para orientar.
- Fuente de verdad: `packages/design-tokens/theme.css`.
- Navegación móvil prevista: Explorar · Reservas · Chat · Perfil. Una persona puede ser dueña y cuidadora.
- Modo oscuro: previsto, no en el MVP.

Formularios: borde `line` `#849089` y errores `danger` `#B3261E`, con contraste AA.
