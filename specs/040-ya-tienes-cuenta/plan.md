# Plan 040: «Ya tienes cuenta», con enlaces

Estado: **borrador, pendiente de aprobación** del product owner.

## Decisiones

- **D1. Mismo origen que los demás correos:** los enlaces salen de `WEB_ORIGINS[0]`, como en los de las reservas, más `/sign-in` y
  `/forgot-password`.
- **D2. El texto recibe la dirección:** `existingAccountMail(to, web)` no lee la configuración; se la pasa `adapters/auth.ts`.

## Constitución

- I: la configuración se queda en el adaptador. IV: los enlaces no llevan datos personales.

## Pruebas

- Primero, en la API: registrarse dos veces manda ese correo con los dos enlaces y sin la dirección de la persona en ellos.
- En el navegador: abrir cada enlace lleva a su pantalla.
