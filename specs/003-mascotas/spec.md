# Spec 003: Mascotas

Estado: aprobada por la autorización general del 2026-12-11.

## Qué y para qué

Quien busca cuidador describe a sus mascotas una vez y las reutiliza en cada reserva (006).

## Historias

1. **Dada** una persona con sesión, **cuando** añade una mascota con nombre y tipo, **entonces**
   aparece en su lista. Si es un perro, indica además el tamaño.
2. **Dada** una mascota suya, **cuando** la edita, le pone o quita foto o la borra, **entonces** el
   cambio se ve en la lista y la foto antigua se elimina.
3. **Dada** la mascota de otra persona, **cuando** intenta verla o cambiarla, **entonces** no existe.
4. Las mascotas salen al descargar los datos y se borran con la cuenta.

## Reglas

- FR-001 Nombre (1 a 40), tipo (perro, gato, otro), tamaño solo para perros, año de nacimiento
  opcional y notas de cuidado opcionales (hasta 1000).
- FR-002 Hasta 20 mascotas por persona.
- FR-003 Son privadas. Un cuidador las verá cuando haya una reserva (006).
- FR-004 La foto se trata como la de perfil: recortada y sin metadatos. Su dirección es aleatoria y
  no se lista en ningún sitio público.

## Fuera de alcance

Vacunas, microchip y documentos (011).
