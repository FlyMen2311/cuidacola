# Spec 039: Salir sin completar el perfil

Estado: **borrador, pendiente de aprobación** del product owner, con su plan.
Depende de la 002 (identidad) y la 020 (pantallas simples, donde está «Mis datos»).

## Qué y para qué

Quien crea una cuenta tiene que completar su perfil. Mientras no lo hace, «Cuenta» le lleva siempre a ese formulario, que solo
tiene «Guardar». No puede cerrar sesión, ni encuentra dónde descargar sus datos o borrar su cuenta, aunque esa pantalla existe y
funciona. Si ha entrado con la cuenta que no era, o en un ordenador compartido, no tiene cómo salir.

Las tiendas de apps piden que borrar la cuenta sea fácil de encontrar.

Visto el 2026-12-23 en la web, en móvil y ordenador, con una cuenta recién creada.

## Historias

### 1. Cerrar sesión (P1)

- **Dado** que he entrado y no tengo perfil, **cuando** pulso «Cerrar sesión» en ese formulario, **entonces** salgo de la cuenta.
- **Dado** que no hay conexión, **entonces** pasa y se dice lo mismo que al cerrar sesión desde «Cuenta».

### 2. Mis datos (P1)

- **Dado** que no tengo perfil, **cuando** pulso «Mis datos», **entonces** puedo descargarlos o borrar mi cuenta, y volver.

## Requisitos

- FR-001 «Guardar» sigue siendo la acción principal; las otras dos van debajo y llaman menos la atención.
- FR-002 En «Editar perfil», con el perfil ya completo, no cambia nada.
- FR-003 Se ve de qué correo es la cuenta, para saber si es la que quería usar.

## Fuera

- Dejar el perfil para más tarde.
