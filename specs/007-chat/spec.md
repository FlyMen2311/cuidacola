# Spec 007: Chat y avisos

Estado: aprobada por la autorización general del 2026-12-11.

## Qué y para qué

Dueño y cuidador se ponen de acuerdo dentro de la app, sin darse el teléfono.

## Historias

### 1. Hablar sobre una reserva (P1)

1. **Dada** una reserva, **cuando** una parte escribe, **entonces** la otra lo ve en pocos segundos si
   tiene el chat abierto.
2. **Dados** mensajes sin leer, **entonces** se ve cuántos en «Mis reservas» y en la reserva.

### 2. Enterarse (P1)

1. **Dado** un primer mensaje sin leer, **cuando** llega, **entonces** quien lo recibe tiene un correo.
   Los siguientes no mandan más correos hasta que lea.

## Reglas

- FR-001 Solo las dos partes de la reserva leen y escriben.
- FR-002 Mensajes de 1 a 2000 caracteres; como máximo 20 por minuto de cada persona en cada reserva (así nadie inunda a
  otra persona; el límite general de la API frena el resto). Cambiado el 2026-12-19 para decir lo que hace el código.
- FR-003 Se puede escribir mientras la reserva está pendiente o aceptada, y 14 días después de
  terminar. Rechazada, cancelada o caducada: solo lectura.
- FR-004 El correo de aviso no lleva el contenido del mensaje.
- FR-005 Los mensajes salen al descargar los datos y se borran con la cuenta.

## Decisiones tomadas (cambiables)

- La app pregunta por mensajes nuevos cada 4 segundos mientras el chat está abierto. Es suficiente al
  empezar; si hace falta, se cambia por una conexión permanente.

## Fuera de alcance (pendiente)

- Notificaciones push: piden cuentas en Expo y Firebase (y Apple, de pago) y una compilación propia.
- Fotos en el chat. Denunciar y moderar (011).
