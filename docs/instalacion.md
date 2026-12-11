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

## Pruebas

```bash
pnpm check                 # formato, tipos, arquitectura, tests y compilación (necesita Kiri)
pnpm --filter e2e e2e      # navegador, contra la aplicación ya arrancada
```
Los correos que envía la aplicación en local se leen en http://localhost:8025.

## 3. Arrancar

```bash
cp .env.example .env
docker compose up --build        # web :8080, API :3000, correo :8025
```
Para móvil, sin contenedor: `pnpm --filter app start` y escanear con Expo Go.
Desde WSL2 el teléfono puede no ver el servidor; usa `pnpm --filter app start -- --tunnel`.

La carpeta se ve desde Windows en `\\wsl.localhost\Ubuntu\home\litvi\projects\cuidacola`.

Si lanzas los recorridos de navegador varias veces seguidas, el límite de intentos de acceso
puede frenarlos. Para ese entorno: `AUTH_RATE_LIMIT=false docker compose up -d --wait`.
