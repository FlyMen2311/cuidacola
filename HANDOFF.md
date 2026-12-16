# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/report-profile-screen` (T009).
- Spec: `specs/018-denunciar-perfiles/spec.md`, approved with its plan on 2026-12-16. What is left of 011 and 012 waits for the
  owner's accounts and decisions.
- Last task done: T009 of 018: «Denunciar esta ficha» on the sitter page and the notice in the account with what to change (`measure` in
  `GET /v1/me`). The shared form moved to `features/reports`. The panel of appeals hides «ver la denuncia» when a suspension comes from
  a profile (`reportedProfileId`): T010 has to link it to the file. Do not release the app before the panel (T010).
  `docker compose build api` builds nothing: the image of the API belongs to `migrate`, so build with `docker compose build`.
- Next task: T010, the tab «Fichas» of the panel. After 018, the
  owner was offered a spec 019 for the photo gallery of the sitter, left over from 015.
- `pnpm check`: passes on `feat/report-profile-screen` (app 86 tests, API 554). Browser journeys: 57 pass, 1 skipped.
- Open problems:
  - With Stripe keys in `.env`, 2 journeys of `search.spec.js` fail (accepting needs the payouts set up). Run them as CI does:
    `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker
    compose up -d --wait`, then `pnpm --filter e2e e2e`. Afterwards, `docker compose up -d --wait` puts it back.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
