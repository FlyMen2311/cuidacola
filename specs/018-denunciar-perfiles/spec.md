# Spec 018: Denunciar un perfil

Estado: **aprobada el 2026-12-16 por el product owner y hecha el 2026-12-17**, con las tres decisiones del final y la
corrección sobre retirar la foto (ver «Las medidas»). Plan aprobado el mismo día.
Depende de la 004 (perfil de cuidador), la 011 (denuncias de personas y sanciones) y la 017 (denuncia de valoraciones), todas
en uso.
Ampliada por la 019 (2026-12-17): la copia incluye la galería y se pueden retirar fotos de la galería sin ocultar la ficha.

## Qué y para qué

La ficha de un cuidador es pública: su nombre, la inicial del apellido, su ciudad, su foto y su presentación. La ve cualquiera,
también sin cuenta y desde un buscador. Hoy solo puede denunciar a esa persona quien tiene una reserva con ella (011 FR-001).
Si la foto es de otra persona, la presentación insulta, enseña un teléfono ajeno o pide pagar por fuera, quien lo ve no tiene
cómo avisar, y el equipo solo puede no hacer nada, dar un aviso o suspender la cuenta entera.

Faltan dos cosas: un botón para avisar y una medida proporcionada, que quite lo que está mal sin echar a la persona.

## Se denuncia lo publicado, no a la persona

La regla de la 011 se mantiene: de **cómo se ha portado** alguien solo avisa quien ha tratado con esa persona, para que no se
pueda acosar a desconocidos. Aquí se denuncia **lo que enseña la ficha**, igual que en la 016 y la 017 se denuncia un texto.

## Qué exige la ley

Los artículos 16 y 17 del Reglamento (UE) 2022/2065, ya tratados en la 016 y la 017: cualquiera debe poder avisar de un contenido
ilegal de forma sencilla, y hay que dar los motivos a quien avisó y a quien lo publicó. Hemos entendido que alcanzan también
a la presentación y a la foto. Lo confirma la revisión legal de la 012.

## Qué hace la competencia

- **Airbnb:** según su ayuda, se puede denunciar un anuncio y también el perfil de una persona, desde el propio perfil,
  eligiendo un motivo.
- **Rover:** hemos encontrado cómo denunciar una conversación, pero no un botón en la ficha del cuidador.
- **Gudog:** sin comprobar.

Son datos de buscador, no de probar las apps: hay que confirmarlos antes de usarlos fuera.

## Historias

### 1. Denunciar una ficha (P1)

1. **Dada** la ficha de un cuidador, **cuando** pulso «Denunciar esta ficha» y elijo un motivo, **entonces** queda registrada y
   se me confirma en pantalla y por correo, sin salir de la página. Funciona con cuenta o dejando nombre y correo.
2. **Dado** que el problema es cómo se portó conmigo, **entonces** el formulario me lleva a denunciarlo desde la reserva.
3. **Dado** que ya la denuncié con mi cuenta y sigue sin decidir, **entonces** se me dice y no se duplica.
4. **Dado** que la ficha es mía, **entonces** no veo el botón.

### 2. Decidir (P1)

1. **Dado** que soy del equipo, **entonces** veo en el panel las fichas denunciadas, la más antigua primero y con las que pasan
   de 48 horas destacadas.
2. **Cuando** abro una, **entonces** veo cómo era la ficha **cuando se denunció** y cómo es ahora, las denuncias y las decisiones
   anteriores sobre esa persona.
3. **Cuando** decido, **entonces** elijo una medida de la tabla, escribo el motivo y confirmo.

### 3. Corregir la ficha (P1)

1. **Dado** que el equipo ha retirado mi foto o ha ocultado mi ficha, **entonces** recibo un correo con el motivo y, al entrar,
   veo qué tengo que cambiar.
2. **Cuando** corrijo el nombre o la presentación, o subo otra foto, **entonces** vuelve a verse sin esperar al equipo.
3. **Dado** que no estoy de acuerdo, **entonces** el correo me dice cómo pedir que otra persona del equipo lo revise.

## Las medidas

| Medida               | Cuándo                                                      | Qué cambia                                                                             |
| -------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **Mantener**         | No incumple nada                                            | Nada                                                                                   |
| **Retirar la foto**  | La foto es de otra persona, ofende o enseña datos           | Sin foto no sale en la búsqueda ni admite solicitudes nuevas (005) hasta que suba otra |
| **Ocultar la ficha** | El problema está en el nombre o en la presentación          | No sale en la búsqueda ni admite solicitudes nuevas hasta que se corrija               |
| **Suspender**        | Estafa, peligro para los animales o la misma falta otra vez | La suspensión de la 011, con su motivo, sus plazos y su revisión                       |

**Corrección al preparar el plan:** el borrador decía que, sin foto, la ficha seguía publicada. No es del todo así. La 005 (FR-001)
ya exige foto para salir en la búsqueda, y sin ella tampoco se puede pedir una reserva. Solo queda abierta la dirección directa
de la ficha. Se mantiene esa regla: al subir otra foto vuelve a aparecer sola.

## Reglas

- FR-001 Puede denunciar una ficha cualquiera que la vea, con cuenta o dejando nombre y correo, menos su dueño.
- FR-002 Motivos: es ofensiva; muestra datos personales; la foto no es suya o se hace pasar por otra persona; pide contactar o
  pagar por fuera, o es publicidad; muestra o propone algo peligroso para los animales; dice algo falso sobre su experiencia o
  sus títulos; otro. El detalle es obligatorio en «dice algo falso» y en «otro», y tiene un máximo de 1000 caracteres.
- FR-003 Al denunciar se guarda **una copia de la ficha en ese momento**: nombre, presentación y foto. Solo la ve el equipo. Sin
  ella bastaría con cambiar la ficha para que no quedara nada que revisar.
- FR-004 Nada se retira ni se oculta solo, ni por el número de denuncias: decide siempre una persona.
- FR-005 Todas las denuncias abiertas de una ficha se cierran con la misma decisión. Una denuncia posterior abre otra.
- FR-006 «Retirar la foto» y «Ocultar la ficha» se pueden aplicar juntas.
- FR-007 Las reservas y las solicitudes que ya existen siguen adelante y se pueden aceptar, con su chat y sus pagos, aunque la ficha se oculte. Quien tiene una la ve
  como siempre.
- FR-008 Mientras la ficha está oculta, su dirección pública responde como si no existiera, también para los buscadores. Sus
  valoraciones no se pierden: vuelven con ella.
- FR-009 La ficha vuelve a verse cuando el cuidador cambia lo que se le pidió cambiar: el nombre o la presentación. Guardar lo
  mismo no la devuelve, y la foto retirada no se puede volver a subir. El cambio queda anotado en el panel para que el equipo lo pueda mirar.
- FR-010 Como en la 016 y la 017: motivo de al menos 20 caracteres y un registro que no se edita ni se borra. No decide quien
  ha denunciado ni quien tiene o ha tenido una reserva con esa persona, y deshacer una medida le toca a otro administrador.
- FR-011 Correos: a quien denuncia, al recibirla y al decidir; al cuidador, solo si hay una medida, con el motivo, qué puede
  hacer y cómo pedir una revisión. Si la ficha se mantiene, no se le avisa.
- FR-012 El cuidador nunca sabe quién le ha denunciado, tampoco por los datos que se descarga.
- FR-013 Límites de envío iguales a los de la 016 para quien denuncia sin cuenta.
- FR-014 Datos personales: las denuncias hechas con cuenta salen en los datos de esa persona y se borran con ella. El nombre y el
  correo de quien denuncia sin cuenta y la copia de la ficha se borran 6 meses después de la decisión. Si el cuidador borra su
  cuenta, la copia se borra con ella.

## Cómo se mide

- Denunciar cuesta **3 toques o menos** con cuenta.
- Toda denuncia se decide en **48 horas**.
- El **100 %** de las medidas tiene motivo, responsable y correo al cuidador.
- Se vigila cuántas denuncias acaban en «Mantener». Si son casi todas, se revisan los motivos del formulario.

## Casos límite

- **Cambia la ficha antes de que se decida:** el equipo ve las dos versiones. Si ya está bien, la mantiene.
- **Apaga el modo cuidador antes de que se decida:** la ficha no se ve, pero la denuncia sigue en la cola con su copia.
- **Está suspendido:** su ficha ya no se ve. La denuncia se decide igual.
- **Denuncian la ficha y una valoración suya:** son dos decisiones.
- **Alguien denuncia a un competidor muchas veces:** con cuenta, una denuncia abierta por ficha; sin cuenta, los límites de
  FR-013. El número no decide nada.
- **No podemos comprobar un título:** se puede pedir por correo que lo acredite. Sin verificación de identidad (011) la app no
  puede prometer que sea cierto.

## Decisiones del product owner (2026-12-16)

1. **La ficha vuelve sola al corregirla.** El cuidador no pierde solicitudes mientras espera y el equipo ve el cambio después.
2. **Si falla el nombre o la presentación, se oculta toda la ficha.** Sin presentación nadie puede elegir bien, y la 004 ya la
   exige para publicarse.
3. **Solo fichas de cuidadores.** El perfil de un dueño y sus mascotas solo los ve quien tiene una reserva con él, que ya puede
   denunciar por la 011.

## Fuera de alcance

- Revisar fotos o textos de forma automática antes de publicarlos.
- Verificar la identidad o los títulos de un cuidador (011).
- Denunciar mensajes del chat: son privados y se denuncian desde la reserva.
