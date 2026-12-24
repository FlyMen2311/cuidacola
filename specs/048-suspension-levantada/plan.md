# Plan 048: Saber que ya puedes entrar

Estado: **aprobado el 2026-12-24** por el product owner.

## Decisiones

- **D1. El repositorio devuelve siempre la dirección** al levantar una suspensión, y si había una revisión pendiente. Sin dirección si
  la cuenta está borrada.
- **D2. Un solo texto** con una frase más para quien había pedido la revisión, en `moderation-mails.ts`.
- **D3. No cambian** la API, la base de datos ni la app.

## Constitución

- I: el texto en la aplicación, la consulta en el adaptador. II: no toca dinero. VII: no sale ningún dato nuevo.

## Pruebas

- Primero, de integración: levantar con y sin revisión pedida, dos veces seguidas y con la cuenta borrada, leyendo los correos.
