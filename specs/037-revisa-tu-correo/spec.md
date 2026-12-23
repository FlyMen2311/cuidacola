# Spec 037: Revisa tu correo

Estado: **aprobada el 2026-12-23** por el product owner, con su plan.
Depende de la 002 (identidad) y la 036 (directo a la reserva).

## Qué y para qué

Al crear la cuenta sale «Revisa tu correo» con un solo botón, «Ir a entrar». Si el correo no llega, o la dirección está mal
escrita, la pantalla no dice qué hacer. Es el último paso antes de usar la app, y quien se atasca ahí se va.

Hoy se puede pedir otro correo, pero solo entrando con la contraseña, y nada lo cuenta.

Visto el 2026-12-23 en el emulador de Android y en el código.

## Historias

### 1. Que me lo envíen otra vez (P1)

- **Dado** que no me llega el correo, **cuando** pulso «Enviar otra vez», **entonces** recibo otro enlace y la pantalla me lo dice.
- **Dado** que lo acabo de pedir, **entonces** el botón espera un minuto y me dice cuánto falta.
- **Dado** que falla la conexión o he pedido demasiados, **entonces** lo dice junto al botón y puedo volver a intentarlo.
- **Dado** que venía de «Pedir reserva», **cuando** abro cualquiera de los dos enlaces, **entonces** sigo hacia esa reserva (036).

### 2. Me equivoqué al escribirlo (P1)

- **Dado** que la dirección que veo no es la mía, **cuando** pulso «Corregir el correo», **entonces** vuelvo al formulario con mi
  nombre y las casillas como los dejé, y el cursor en el correo.

### 3. Saber dónde mirar (P2)

- **Dado** que estoy en esta pantalla, **entonces** leo que puede tardar unos minutos y que mire en la carpeta de spam.

## Requisitos

- FR-001 La pantalla dice lo mismo tenga o no cuenta esa dirección: no revela quién usa la app.
- FR-002 La contraseña no se guarda fuera de la pantalla del registro. Al corregir el correo se escribe otra vez.
- FR-003 Los avisos los oye también un lector de pantalla.
- FR-004 «Ir a entrar» sigue estando, y es la acción principal.

## Fuera

- Borrar la cuenta creada con la dirección equivocada: queda sin confirmar y no sirve para entrar.
- Cambiar el correo de una cuenta ya confirmada.
- La pantalla de «He olvidado mi contraseña».
