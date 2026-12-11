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

## Marca, movimiento e ilustraciones

- **Marca**: una cola que se curva formando una «C». El trazo vive en
  `apps/app/src/components/brand/mark.ts`; los iconos se regeneran con `bash scripts/brand-icons.sh`.
- **Movimiento**: usar `components/motion.tsx` (`Rise`, `Pop`, `Float`, `PressableScale`).
  Respeta «reducir movimiento».
- **Ilustraciones**: dibujos propios en `components/illustrations/`, para la marca y los
  estados vacíos. Las personas se muestran con fotos reales.
- **Web pregenerada**: el primer render del navegador debe ser igual al generado. Los colores
  fuera de clases se piden con `useThemeColor`, y lo que dependa de la URL espera a
  `useHydrated`. Los componentes de terceros no admiten clases sin `withUniwind`.
