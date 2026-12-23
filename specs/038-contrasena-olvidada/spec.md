# Spec 038: Contraseña olvidada

Estado: **aprobada el 2026-12-23** por el product owner, con su plan.
Depende de la 002 (identidad), la 036 (directo a la reserva) y la 037 (revisa tu correo).

## Qué y para qué

Quien olvida su contraseña ya tiene cuenta y quiere entrar. Hoy se puede atascar en tres sitios, vistos en la web, en móvil y
ordenador, el 2026-12-23:

- Tras pedir el enlace solo queda «Ir a entrar»: no dice a qué dirección, ni deja pedirlo otra vez ni corregirla.
- Si venía de «Pedir reserva», al volver a entrar se ha perdido el cuidador elegido.
- Si el enlace ya se ha usado, al guardar la contraseña sale «Algo ha fallado. Inténtalo de nuevo.», y por mucho que lo intente no
  funcionará. Nada ofrece pedir otro.

## Historias

### 1. Que me llegue el enlace (P1)

- **Dado** que he pedido el enlace, **entonces** leo a qué dirección, que puede tardar unos minutos y que mire en spam.
- **Dado** que no me llega, **cuando** pulso «Enviar otra vez», **entonces** se pide otro, y el botón espera un minuto como en la 037.
- **Dado** que me equivoqué al escribirla, **cuando** pulso «Corregir el correo», **entonces** vuelvo al campo con lo que escribí.

### 2. Un enlace que ya no sirve (P1)

- **Dado** que el enlace ha caducado o ya se ha usado, **cuando** guardo la contraseña, **entonces** me lo dice y me ofrece «Pedir otro
  enlace», igual que hace ya si el enlace viene mal.

### 3. Seguir hacia la reserva (P2)

- **Dado** que venía de «Pedir reserva», **cuando** cambio la contraseña y entro, **entonces** llego a la reserva con ese cuidador.

## Requisitos

- FR-001 La pantalla no revela si esa dirección tiene cuenta: sigue diciendo «si hay una cuenta con ese correo».
- FR-002 El destino solo puede ser una ruta de la app (036).
- FR-003 El correo no se pone en la dirección de la página: es un dato personal y quedaría en el historial.
- FR-004 Los avisos los oye también un lector de pantalla.

## Fuera

- Entrar solo tras cambiar la contraseña: se entra con la nueva, como hoy.
