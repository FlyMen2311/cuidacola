# Plan 043: Antes de responder

Estado: **aprobado el 2026-12-23** por el product owner.

## Decisiones

- **D1. La API no cambia.** Lo que recibirá el cuidador ya llega con el pago, y el primer día, con la reserva.
- **D2. Una frase sobre los botones** de `BookingDetail`, solo con la solicitud pendiente: al cuidador, «Recibirás 8,07 €, ya sin la
  comisión. Puedes responder hasta el lunes, 28 de diciembre.»; al dueño, «Puede responder hasta el lunes, 28 de diciembre.».
- **D3. La frase guarda su sitio** mientras llega el pago, como en la 042.
- **D4. `period` de `calendar.ts` escribe el día de la semana corto.** El panel del equipo usa las fechas de hoy, con otra función.

## Constitución

- I: no toca el dominio ni la API. II: ninguna cifra de dinero se calcula en la app. IV: no se guarda nada nuevo.

## Pruebas

- Primero, en el navegador: las dos partes leen su frase, con la cifra que da la API, y deja de salir al responder.
- Sin la respuesta del pago, no hay cifra y se puede aceptar.
- Unitarias de `period`: un día, varios y cambio de año.
- Las de 320 píxeles y letra ampliada (032) y las de la 042 siguen pasando.
