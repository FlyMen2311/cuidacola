# Plan 047: Los correos de una disputa dicen de qué reserva hablan

Estado: **aprobado el 2026-12-24** por el product owner.

## Decisiones

- **D1. Los textos salen del adaptador** a `disputes/application/dispute-mails.ts`, sin dependencias, como `booking-mails.ts` (044).
- **D2. La primera frase es la misma función** que usan los correos de una reserva; no se copia.
- **D3. El envío también:** buscar la dirección, el nombre y saltarse las cuentas borradas pasa a una pieza que usan los dos avisos.
- **D4. No cambian** el dominio, la API ni la base de datos.

## Constitución

- I: textos en la aplicación, envío en el adaptador. II: no toca dinero. VII: no sale ningún dato nuevo salvo el nombre de pila, que
  la otra parte ya ve en la reserva.

## Pruebas

- Primero, unitarias de cada correo y de cada parte, y de que no sale nada de lo que escriben las personas.
- De integración: una disputa de principio a fin, leyendo lo que recibe cada uno, y con una cuenta borrada.
