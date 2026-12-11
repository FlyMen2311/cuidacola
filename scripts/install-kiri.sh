#!/usr/bin/env bash
# Installs a pinned Kiri release after verifying its checksum. Asks for sudo.
set -euo pipefail
VERSION=0.3.2
DEB="kiri_${VERSION}_amd64.deb"
BASE="https://github.com/libracoder/kiri/releases/download/v${VERSION}"
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
chmod 755 "$dir"
cd "$dir"
curl -fsSLO "$BASE/$DEB"
curl -fsSLO "$BASE/SHA256SUMS"
grep " \*\?${DEB}\$" SHA256SUMS | sha256sum -c -
sudo apt-get install -y "./$DEB"
sudo kiri host-access "$USER"
echo "Done. Run 'wsl --shutdown' from Windows, reopen, then: docker run --rm hello-world"
