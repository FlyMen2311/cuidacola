# Medidas

Cómo se miran los criterios de «Cómo se mide» de las specs que necesitan datos reales. Solo totales: ninguna consulta enseña a
una persona, y no se guarda nada nuevo para medir. Si un grupo tiene menos de 20 cuidadores, el resultado no dice nada todavía.

Se lanzan contra la base de datos, solo de lectura:

```bash
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < consulta.sql
```

## Galería del cuidador (019), a los dos meses del lanzamiento

**Activo** es quien tiene el modo cuidador encendido, foto de perfil y oferta. Incluye a quien esté suspendido u oculto ese día.

¿La mitad de los activos tiene al menos 3 fotos?

```sql
set default_transaction_read_only = on;
with active as (
  select p.user_id, (select count(*) from gallery_photo g where g.user_id = p.user_id) as photos
  from profile p join sitter_offer o on o.user_id = p.user_id
  where p.sitter_enabled and p.photo_key is not null
)
select count(*) as activos,
       count(*) filter (where photos >= 3) as con_3_o_mas,
       round(100.0 * count(*) filter (where photos >= 3) / nullif(count(*), 0), 1) as por_ciento
from active;
```

¿Reciben más solicitudes por persona los que tienen galería? Cuenta las de los últimos 60 días. Solo entran los cuidadores que ya
tenían la oferta publicada al empezar ese plazo, para no comparar a quien lleva dos meses con quien llegó ayer.

```sql
set default_transaction_read_only = on;
with active as (
  select p.user_id,
         exists (select 1 from gallery_photo g where g.user_id = p.user_id) as con_galeria,
         (select count(*) from booking b
           where b.sitter_id = p.user_id and b.created_at >= now() - interval '60 days') as requests
  from profile p join sitter_offer o on o.user_id = p.user_id
  where p.sitter_enabled and p.photo_key is not null and o.created_at < now() - interval '60 days'
)
select con_galeria, count(*) as cuidadores, sum(requests) as solicitudes,
       round(avg(requests), 2) as por_cuidador
from active group by con_galeria order by con_galeria;
```

El grupo es el de hoy: quien puso la galería a mitad del plazo cuenta entero en «con galería». Que salga mejor tampoco prueba que sea
por las fotos, porque quien las pone suele cuidar más su ficha.
