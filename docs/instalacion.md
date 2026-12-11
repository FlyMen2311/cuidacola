# Instalación (WSL2 Ubuntu 24.04)

## 1. Kiri (una vez, pide tu contraseña de sudo)

```bash
bash ~/projects/cuidacola/scripts/install-kiri.sh
```
Abre una terminal nueva para aplicar el grupo `kiri` (si sigue sin permiso, `wsl --shutdown` en Windows).
El grupo `kiri` equivale a root, igual que `docker`. Kiri está en beta; `compose.yaml` es estándar,
así que se puede volver a Docker sin cambios.

## 2. Herramientas

```bash
mise install && pnpm install && pnpm exec lefthook install
```

## Probar en un Android virtual (Windows + WSL2)

Con el SDK de Android instalado en Windows y un dispositivo virtual creado, desde WSL:

```bash
adb=/mnt/c/Users/$WIN_USER/AppData/Local/Android/Sdk/platform-tools/adb.exe
for port in 8081 3000 8025; do "$adb" reverse tcp:$port tcp:$port; done
NODE_OPTIONS=--dns-result-order=ipv4first pnpm --filter app exec expo start --go --localhost
```
En el emulador, instala Expo Go y abre `exp://localhost:8081`. Sin `ipv4first`, Windows solo
reenvía el puerto de Metro por IPv6 y la app no carga. Un iPhone no se puede simular sin un Mac.

## Pruebas

```bash
pnpm check                 # formato, tipos, arquitectura, tests y compilación (necesita Kiri)
pnpm --filter e2e e2e      # navegador, contra la aplicación ya arrancada
```
Los correos que envía la aplicación en local se leen en http://localhost:8025.

## 3. Arrancar

```bash
cp .env.example .env              # si ya tienes .env, añade las variables nuevas del ejemplo
docker compose up --build        # web :8080, API :3000, correo :8025
```
Para móvil, sin contenedor: `pnpm --filter app start` y escanear con Expo Go.
Desde WSL2 el teléfono puede no ver el servidor; usa `pnpm --filter app start -- --tunnel`.

La carpeta se ve desde Windows en `\\wsl.localhost\Ubuntu\home\litvi\projects\cuidacola`.

Si lanzas los recorridos de navegador varias veces seguidas, el límite de intentos de acceso
puede frenarlos. Para ese entorno: `AUTH_RATE_LIMIT=false docker compose up -d --wait`.
