# Spec 040: «Ya tienes cuenta», con enlaces

Estado: **borrador, pendiente de aprobación** del product owner, con su plan.
Depende de la 002 (identidad) y la 038 (contraseña olvidada).

## Qué y para qué

Cuando alguien se registra con un correo que ya tiene cuenta, la pantalla no lo dice, por privacidad, y se avisa por correo a su
dueño: «inicia sesión o recupera tu contraseña». Ese correo no lleva ningún enlace, así que quien olvidó que tenía cuenta tiene que
volver a la app y buscar dónde se hace.

Visto el 2026-12-23 en el buzón de pruebas.

## Historia

### 1. Entrar desde el correo (P1)

- **Dado** que ya tengo cuenta e intento registrarme otra vez, **cuando** abro el correo, **entonces** tengo un enlace para entrar y
  otro para recuperar la contraseña, y cada uno abre su pantalla.

## Requisitos

- FR-001 Los enlaces no llevan el correo ni ningún código: solo abren la pantalla, y no dan acceso a la cuenta.
- FR-002 El correo dice qué hacer si no has sido tú: nada, tu cuenta sigue igual.
- FR-003 La pantalla de registro no cambia y sigue sin revelar si un correo tiene cuenta.

## Fuera

- El diseño de los correos, que siguen siendo de texto.
