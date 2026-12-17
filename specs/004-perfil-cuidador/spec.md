# Spec 004: Perfil de cuidador

Estado: aprobada por la autorización general del 2026-12-11. Se adelanta a la 003 porque hacerse
cuidador es lo primero que se ha pedido ver completo.
Ampliada por la 019 (2026-12-17): el cuidador puede añadir a su ficha hasta 8 fotos de su casa.

## Qué y para qué

Una persona con el modo cuidador activo cuenta qué ofrece: servicios y precios, qué animales acepta
y qué días puede. Es lo que verá quien busque cuidador (spec 005) y lo que se podrá reservar (006).

## Historias

### 1. Ofrecer cuidados (P1)

1. **Dada** una persona con modo cuidador, **cuando** guarda una presentación, al menos un servicio
   con precio, los animales que acepta y sus días, **entonces** su oferta queda guardada.
2. **Dado** un formulario incompleto, **cuando** guarda, **entonces** ve qué falta junto a cada campo.
3. **Dada** una oferta guardada, **cuando** vuelve, **entonces** puede cambiarla.

### 2. Qué ven los demás (P1)

1. **Dado** un cuidador con oferta, **cuando** otra persona consulta su ficha, **entonces** ve
   nombre, inicial, municipio, foto, presentación, servicios, precios, animales y días; nunca datos
   de contacto ni código postal.
2. **Dado** un cuidador que desactiva el modo, **cuando** consultan su ficha, **entonces** no existe.
   Su oferta se conserva por si vuelve.

### 3. Mis datos (P1)

La oferta aparece al descargar los datos y se borra con la cuenta.

## Reglas

- FR-001 Servicios: alojamiento (precio por noche), visita a domicilio (por visita) y paseo (por
  paseo). Cada uno es opcional; hace falta al menos uno. De 1 a 500 €.
- FR-002 Presentación de 40 a 1000 caracteres.
- FR-003 Animales: perro, gato u otros. Si acepta perros, indica tamaños.
- FR-004 De 1 a 10 animales a la vez.
- FR-005 Al menos un día de la semana. Las fechas sueltas y el calendario llegan con las reservas.
- FR-006 Solo con modo cuidador activo, que ya exige correo confirmado (002 FR-002).

## Decisiones tomadas (cambiables)

- El precio guardado es el que fija el cuidador. Cómo se suma o descuenta la comisión del 15 % se
  decide antes de la 008 y no se muestra todavía.
- Para aparecer en la búsqueda (005) hará falta además foto. La app lo avisa desde ahora.
- Ampliado en la 018: cualquiera puede denunciar la ficha. Si el equipo retira la foto u oculta la ficha, la cuenta dice por qué y
  qué cambiar, y la ficha vuelve al corregirla.

## Fuera de alcance

Ficha pública con diseño y SEO (005), calendario y excepciones (006), verificación de identidad (011).
