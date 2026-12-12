# Tareas 011

- [x] T001 Denunciar desde una reserva (API, pruebas, pantalla).
- [x] T002 Panel de moderación y sanciones, en la pestaña «Denuncias» del panel: cola por antigüedad con
      quien han denunciado tres personas distintas primero (nunca una sanción automática), ficha con el chat de
      la reserva, y decisión con motivo escrito: sin medidas, aviso o suspensión (7, 30, 90 días o hasta que se
      levante). El registro no se edita ni se borra (disparador en la base de datos). Suspender cierra sus
      sesiones al instante, le impide entrar (contraseña o Google), lo quita de la búsqueda y de su ficha, y
      cancela sus reservas pendientes con devolución completa al dueño; al sancionado se le envía el motivo por
      correo, sin decir quién denunció, y a la otra parte de cada reserva se le avisa de la cancelación.
- [ ] T002b Revisión de una sanción por otro administrador (como en disputas), a petición de la persona
      sancionada. Hoy la suspensión se puede levantar, pero no hay camino para que ella lo pida.
- [ ] T003 Verificación de identidad (necesita un proveedor, probablemente de pago).
- [x] T004 Bloquear personas: desde una reserva, y la lista en Cuenta para deshacerlo. Ninguno de los dos puede
      pedir reservas al otro y la otra persona no recibe aviso (responde como un cuidador no disponible). Las
      reservas ya hechas siguen. La búsqueda y las fichas públicas no cambian: son páginas públicas que se
      comparten sin sesión; ocultar a alguien ahí pide búsqueda distinta para cada persona y queda aparte.
