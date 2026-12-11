# Spec 005: Búsqueda de cuidadores

Estado: aprobada por la autorización general del 2026-12-11.

## Qué y para qué

Quien necesita cuidado encuentra personas cerca, ve lo que ofrecen y cuánto cuesta. Sin crear
cuenta: se mira primero y se registra al reservar.

## Historias

### 1. Buscar cerca (P1)

1. **Dado** un código postal, **cuando** busco, **entonces** veo cuidadores ordenados del más cercano
   al más lejano, con foto, nombre, municipio, distancia y precios.
2. **Dados** los filtros de servicio, animal, tamaño de perro, distancia y precio máximo, **cuando**
   busco, **entonces** solo veo quien los cumple.
3. **Dada** una búsqueda sin resultados, **entonces** lo veo explicado y puedo ampliar la distancia.
4. **Dada** una persona con perfil, **cuando** abre la búsqueda, **entonces** su código postal ya
   está escrito.

### 2. Ver una ficha (P1)

1. **Dado** un resultado, **cuando** lo abro, **entonces** veo presentación, servicios, precios,
   animales, tamaños y días.

## Reglas

- FR-001 Solo aparece quien tiene el modo cuidador activo, oferta y foto.
- FR-002 Nunca se muestran código postal, contacto ni apellidos completos.
- FR-003 La distancia se calcula entre centros de código postal y se redondea a kilómetros.
- FR-004 Distancias: 5, 10, 25 (por defecto) y 50 km. 20 resultados por página.
- FR-005 El precio máximo se aplica al servicio elegido, así que exige elegir uno.
- FR-006 La ubicación de quien busca no se guarda.

## Decisiones tomadas (cambiables)

- Coordenadas de códigos postales: [GeoNames](https://www.geonames.org) (CC BY 4.0), guardadas en la
  base de datos. Ninguna dirección sale a un servicio externo y no cuesta nada.
- Con búsquedas desde varios sitios se podría deducir el código postal de un cuidador, no su
  dirección. Se acepta.
- Orden por cercanía; el ranking por valoraciones llega con la 009.

## Fuera de alcance (pendiente)

- Mapa: el proveedor de mapas en Android pide cuenta de pago o una compilación propia.
- Renderizado en servidor de las fichas para buscadores (SEO), antes del lanzamiento (012).
- Filtro por fechas, con el calendario de reservas (006).
- Crédito a GeoNames visible dentro de la app, antes del lanzamiento (012); hoy está en el README.
