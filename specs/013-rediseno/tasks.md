# Tareas de la spec 013: Rediseño visual

- [x] T001 Auditoría (ver `auditoria.md`; chat, mascotas, cuenta y valoraciones quedan para T006): capturar todas las pantallas actuales (Android y web, 360 px), listar los
      problemas de cada una y los componentes que se repiten.
- [x] T002 (hecha; aceptada por el producto el 2026-12-19) Sistema visual y 4 pantallas de muestra (inicio, resultados, ficha, reserva con pago):
      tokens nuevos en `theme.css`, escala tipográfica, sombras, componentes base, y las pantallas
      renderizadas y revisadas. **Se detiene aquí para que el producto apruebe.**
- [x] T003 Componentes compartidos (botones por jerarquía, avatar con foto y valoración ya existían desde T002; añadidos `Loading` con esqueletos, `EmptyState` y `ErrorState` en `components/states.tsx`, usados en todas las pantallas; la insignia de verificado queda para la spec 011, porque aún no existe la verificación real).
- [x] T004 Navegación inferior con insignia de mensajes: Explorar, Reservas y Cuenta. El chat no tiene pestaña propia porque cada conversación cuelga de una reserva; el aviso de no leídos va en Reservas.
- [x] T005 Recorrido principal (queda la pantalla de pago hasta fusionar la 008b): inicio, búsqueda, ficha, reservar, reserva y pago.
- [x] T006 Chat (la bandeja es la lista de Reservas, con insignia de no leídos; no hay endpoint de último mensaje): bandeja, cabecera con confianza, tarjeta de reserva fija con su acción y burbujas.
- [x] T006b Resto (hecho en `Screen`; acceso y registro vistos en web, el resto en 360 px): acceso, registro, perfil, cuenta, mascotas y valoraciones.
- [x] T007 Movimiento (hecho: transición lateral común, celebración al enviar la solicitud, barra inferior y botones con vibración, todo con «reducir movimiento»). **Descartada la foto compartida entre tarjeta y ficha**: con Reanimated 4.7.1 es experimental (activa por defecto desde la 4.8), exige un flag y una compilación de desarrollo (no funciona en Expo Go), no existe en web y no consta que el `Stack` de Expo Router la soporte. Retomar al subir Reanimated a 4.8 o más.
- [~] T008 Revisión final (hecha: contraste AA de los pares nuevos con una corrección, 360 px, exportación web, `pnpm check`; en el emulador Android (Pixel, API 35) se auditó el árbol de accesibilidad de inicio, registro, acceso, búsqueda, cuenta, reservas y mascotas: todo con etiqueta, y los objetivos táctiles subieron de 44 a 48 dp. **Pendiente**: pago y aspecto de la 008b tras fusionar; probar con TalkBack y con un lector en voz real; rendimiento en móvil real: en el emulador, que dibuja por software y con Expo Go en desarrollo, la mediana es de 48 ms por cuadro, lo que no permite concluir nada): accesibilidad, 360 px, web pregenerada, rendimiento, `pnpm check`.
