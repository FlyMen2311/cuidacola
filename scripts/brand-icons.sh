#!/usr/bin/env bash
# Regenerates apps/app/assets/*.png from the brand mark, in Playwright's own image.
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(node -p "require('./e2e/node_modules/@playwright/test/package.json').version")
docker run --rm --ipc host --user "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD:/repo" \
  "mcr.microsoft.com/playwright:v${VERSION}-noble" node /repo/scripts/brand-icons.mjs
