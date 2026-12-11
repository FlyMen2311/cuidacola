#!/usr/bin/env bash
# Installs a pinned Kiri release after verifying its checksum. Asks for sudo. Safe to run again.
set -euo pipefail
VERSION=0.3.2
DEB="kiri_${VERSION}_amd64.deb"
BASE="https://github.com/libracoder/kiri/releases/download/v${VERSION}"
KIRI_USER="${KIRI_USER:-$USER}"
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
chmod 755 "$dir"
cd "$dir"
curl -fsSLO "$BASE/$DEB"
curl -fsSLO "$BASE/SHA256SUMS"
grep " \*\?${DEB}\$" SHA256SUMS | sha256sum -c -

# A stale package index asks for versions the mirrors no longer serve.
sudo apt-get update

# Docker Desktop can leave a dead /usr/bin/docker link behind. The package never
# overwrites an existing one, so `docker` would stay broken.
if [ -L /usr/bin/docker ] && [ ! -e /usr/bin/docker ]; then
  sudo rm /usr/bin/docker
fi

# Recommends pull in the GTK desktop window, which WSL does not need. AppArmor we keep.
sudo apt-get install -y --no-install-recommends apparmor "./$DEB"
sudo kiri host-access "$KIRI_USER"
echo "Done. Open a new terminal (or run 'wsl --shutdown'), then: docker run --rm hello-world"
