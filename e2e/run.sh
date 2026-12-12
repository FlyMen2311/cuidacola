#!/usr/bin/env bash
# Runs the browser tests against the running compose stack, in Playwright's own image.
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(node -p "require('./e2e/node_modules/@playwright/test/package.json').version")
docker run --rm --network host --ipc host \
  --user "$(id -u):$(id -g)" -e HOME=/tmp -e CI="${CI:-}" \
  -v "$PWD:/repo" -w /repo/e2e \
  "mcr.microsoft.com/playwright:v${VERSION}-noble" \
  ./node_modules/.bin/playwright test "$@"
