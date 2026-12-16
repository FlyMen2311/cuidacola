# Spec 009: Valoraciones y ranking

Estado: aprobada por la autorización general del 2026-12-11.

## Qué y para qué

Tras un cuidado, las dos partes se valoran. Las valoraciones dan confianza a quien busca y ordenan a
los cuidadores.

## Historias

### 1. Valorar (P1)

1. **Dada** una reserva terminada, **cuando** una parte pone de 1 a 5 estrellas y, si quiere, un
   comentario, **entonces** queda guardado y no se puede cambiar.
2. **Dado** que solo ha valorado una parte, **entonces** nadie ve su valoración (salvo ella misma)
   hasta que valore la otra o pasen 14 días: así nadie valora por represalia.

### 2. Ver valoraciones (P1)

1. **Dada** la ficha de un cuidador, **entonces** veo su nota media, cuántas valoraciones tiene y
   las últimas con su comentario y el nombre y la inicial de quien las escribió.
2. **Dada** una solicitud, **entonces** el cuidador ve la nota media de quien la hace.

### 3. Orden de la búsqueda (P1)

1. **Dada** una búsqueda, **cuando** elijo orden, **entonces** puedo ver primero los recomendados
   (por defecto), los más cercanos o los mejor valorados.

## Reglas

- FR-001 Solo las dos partes de una reserva aceptada y terminada, una valoración cada una, hasta 14
  días después de la última noche o día.
- FR-002 Estrellas enteras de 1 a 5; comentario opcional de hasta 1000 caracteres.
- FR-003 Una valoración se ve cuando valoran las dos partes, o pasados 14 días del fin de la reserva.
- FR-004 La nota de un cuidador es la media de lo que dicen quienes le contrataron, ya visibles. Para
  ordenar se suaviza con una media previa de 4,2 con peso de 3 valoraciones, de modo que un solo
  cinco no coloca a nadie por encima de quien tiene muchas buenas.
- FR-005 «Recomendados» ordena por esa nota suavizada, restando una estrella por cada 10 km.
- FR-006 Las valoraciones se borran con la cuenta; salen en los datos de quien las escribió y de
  quien las recibió.

## Fuera de alcance

Responder a una valoración, denunciar o moderar comentarios (011), fotos en valoraciones.

> Ampliado después: responder y denunciar respuestas, en la 016; denunciar valoraciones, en la 017. Desde la 017, una
> valoración retirada no se ve ni cuenta en la media, y un comentario oculto deja sus estrellas.
