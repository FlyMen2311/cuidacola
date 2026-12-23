# Instalación (WSL2 Ubuntu 24.04)

## 1. Kiri (una vez, pide tu contraseña de sudo)

```bash
bash ~/Projects/cuidacola/scripts/install-kiri.sh
```
Abre una terminal nueva para aplicar el grupo `kiri` (si sigue sin permiso, `wsl --shutdown` en Windows).
El grupo `kiri` equivale a root, igual que `docker`. Kiri está en beta; `compose.yaml` es estándar,
así que se puede volver a Docker sin cambios.

## 2. Herramientas

```bash
mise install && pnpm install && pnpm exec lefthook install
```

## Probar en un Android virtual (Windows + WSL2)

Desde la spec 005 la app lleva mapas nativos (MapLibre), que **no funcionan en Expo Go**: se usa una
compilación de desarrollo propia (`expo-dev-client`). No hace falta cuenta de Expo.

### Una vez: herramientas de Android dentro de WSL

El SDK de Windows no sirve para compilar desde Linux; hace falta uno en WSL (unos 2 GB).

```bash
mise install                      # incluye el JDK (Temurin 21)
mkdir -p ~/android-sdk/cmdline-tools && cd ~/android-sdk
curl -LO https://dl.google.com/android/repository/commandlinetools-linux-14742923_latest.zip
unzip -q commandlinetools-linux-*_latest.zip -d cmdline-tools && mv cmdline-tools/cmdline-tools cmdline-tools/latest
export ANDROID_HOME=~/android-sdk
yes | mise exec -- $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager --licenses
mise exec -- $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager "platform-tools" "platforms;android-37.0" "build-tools;37.0.0" "ndk;27.1.12297006"
```
Las versiones salen de `react-native/gradle/libs.versions.toml`; si Expo sube de SDK, vuelve a mirarlas.
Expo no da soporte oficial a compilar desde WSL, pero funciona.

### Compilar e instalar

```bash
cd apps/app
export ANDROID_HOME=~/android-sdk
pnpm exec expo prebuild --platform android --no-install     # genera android/ (no se sube a git)
(cd android && mise exec -- ./gradlew :app:assembleDebug -PreactNativeArchitectures=x86_64)
adb=/mnt/c/Users/$WIN_USER/AppData/Local/Android/Sdk/platform-tools/adb.exe
"$adb" install -r "$(wslpath -w android/app/build/outputs/apk/debug/app-debug.apk)"
```
Solo hay que recompilar al cambiar dependencias nativas o `app.json`; el código de la app se recarga solo.

### Arrancar

```bash
for port in 8081 3000 8025; do "$adb" reverse tcp:$port tcp:$port; done
NODE_OPTIONS=--dns-result-order=ipv4first pnpm --filter app exec expo start --dev-client --localhost
```
Abre la app «Cuidacola» en el emulador. Sin `ipv4first`, Windows solo reenvía el puerto de Metro por
IPv6 y la app no carga. Un iPhone no se puede simular sin un Mac (o EAS, que pide cuenta de Expo).
Si tras muchas horas va a tirones o dice que la app «no responde», cierra el emulador y ábrelo otra vez; reiniciar Android no basta.
El identificador de paquete `com.cuidacola.app` es provisional hasta registrar el dominio (spec 012).

## Pruebas

```bash
pnpm check                 # formato, tipos, arquitectura, tests y compilación (necesita Kiri)
pnpm --filter e2e e2e      # navegador, contra la aplicación ya arrancada
pnpm demo                  # seis cuidadores, mascotas, reservas y valoraciones con fotos reales (solo en local)
```
`pnpm demo` no hace nada si ya hay datos de demostración, para no ver a cada cuidador dos veces en la
búsqueda. Para crear otro juego: `pnpm demo --again`.

Los correos que envía la aplicación en local se leen en http://localhost:8025.

Para los recorridos de navegador, arranca la aplicación como el CI: sin límites de intentos y con pagos simulados. Con las claves
de Stripe en `.env` fallan dos de `search.spec.js`, porque aceptar pide tener los cobros configurados. Al acabar,
`docker compose up -d --wait` la deja como estaba.

```bash
AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= \
  docker compose up -d --wait
```

### Cuando algo falla sin motivo claro

- **Un recorrido falla solo en el CI:** baja su grabación con `gh run download <run>`; se guarda dos semanas.
- **`__d is not defined` o `ERR_NETWORK_CHANGED`:** Docker cambió la red al arrancar o parar un contenedor, y el navegador perdió
  sus descargas. No pases `pnpm check` a la vez que los recorridos: sus pruebas arrancan contenedores.
- **El CI dice que el cliente de la API está anticuado y aquí pasa:** borra `apps/api/dist` y repite `pnpm api:generate`.

## Dar el rol de administrador

El panel de administración (spec 010) es solo para quien está en la tabla `admin`, y no hay pantalla para
añadir a nadie: se hace en la base de datos. La persona se registra como cualquiera y después:

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c \
  "insert into admin (user_id) select id from \"user\" where email = '"'"'persona@ejemplo.com'"'"'"'
```

Para quitarlo, `delete from admin where user_id = …`. El panel está en `/admin` (solo navegador de
escritorio) y pide volver a introducir la contraseña si la sesión tiene más de 5 minutos.

Conviene que haya **al menos tres**: no decide quien participa en la reserva, y quien oculta o retira una valoración o una
respuesta no puede deshacerlo.

## Vigilar qué valoraciones se retiran

Una vez al mes, esta consulta dice cuántas estrellas tenían las valoraciones sobre las que se ha decidido en los últimos 90
días. Si casi todas las retiradas tienen 1 o 2, hay que revisar el criterio (spec 017): se retira por ser falsa, escrita bajo
presión o de otro cuidado, nunca por ser mala.

```bash
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
select rating as estrellas,
       count(*) filter (where outcome = 'withdrawn') as retiradas,
       count(*) filter (where outcome = 'comment_hidden') as comentario_oculto,
       count(*) filter (where outcome = 'kept') as mantenidas,
       count(*) filter (where outcome = 'restored') as devueltas
from text_decision
where target = 'review' and decided_at > now() - interval '90 days'
group by rating order by rating;
SQL
```

Cuenta decisiones, no valoraciones: una que se retiró y luego se devolvió sale en las dos columnas. Las estrellas se guardan
con la decisión, así que se cuentan aunque la valoración ya no exista.

## 3. Arrancar

```bash
cp .env.example .env              # si ya tienes .env, añade las variables nuevas del ejemplo
docker compose up --build        # web :8080 (servidor Node con SSR), API :3000, correo :8025
```
Para móvil, sin contenedor: `pnpm --filter app start` y escanear con Expo Go.
Desde WSL2 el teléfono puede no ver el servidor; usa `pnpm --filter app start -- --tunnel`.

La carpeta se ve desde Windows en `\\wsl.localhost\Ubuntu\home\litvi\Projects\cuidacola`.

## Detrás de un proxy (producción)

La API limita las peticiones por dirección (`API_RATE_LIMIT_PER_MINUTE`, 300 por defecto; menos en
las subidas de fotos y en el enlace de revisión) y los intentos de acceso. Los contadores están en
la base de datos, así que sobreviven a reinicios y se comparten entre réplicas.

Eso solo funciona si la API sabe **la dirección de cada persona**. Detrás de un proxy o balanceador
hay que decirle en cuánto confiar con `TRUST_PROXY`:

- vacío o `false` (por defecto): no se cree ninguna cabecera `X-Forwarded-For`. Correcto sin proxy.
- un número (`1`): cuántos proxies hay delante; se toma la dirección que añadió el más cercano.
- direcciones o rangos (`10.0.0.0/8,172.16.0.0/12`): solo se cree la cabecera si llega desde ahí.
- `true`: se cree todo el recorrido; solo para una red cerrada, porque un cliente podría escribir
  la dirección que quiera.

Si se deja vacío detrás de un proxy, todo el mundo parece ser el proxy y comparte un único límite.
Si se pone de más, cualquiera puede esquivar el límite escribiendo la cabecera. Las páginas públicas que renderiza el servidor web (ficha del cuidador) llaman a la API desde una
sola dirección; para que no compartan límite, API y web comparten `INTERNAL_API_KEY` (valor largo
aleatorio, solo en el servidor) y la API no cuenta esas llamadas. Si el contador
falla, la petición pasa y se anota un aviso: el limitador no tumba el servicio.
