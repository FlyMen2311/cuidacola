# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/gallery-tables` (019 T002).
- Spec: `specs/019-galeria-cuidador/spec.md`, approved by the owner on 2026-12-17; like its plan. What is left of
  011 and 012 waits for the owner's accounts and decisions.
- Last task done: T002 of 019: migration `0032_gallery` (`gallery_photo`, `profile_copy_photo`, `removed_photo`), not used yet. The measure
  `gallery_removed` is declared but never offered: the API passes an empty gallery until T007. Build the images with
  `docker compose build` (no service name).
- Next task: T003, the photos in two sizes. The gallery must not be released before T008.
- `pnpm check`: passes on `feat/gallery-tables` (app 90 tests, API 573). Browser journeys not repeated: no screen changed (61 pass, 1 skipped).
- Open problems:
  - With Stripe keys in `.env`, 2 journeys of `search.spec.js` fail (accepting needs the payouts set up). Run them as CI does:
    `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker
    compose up -d --wait`, then `pnpm --filter e2e e2e`. Afterwards, `docker compose up -d --wait` puts it back.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
