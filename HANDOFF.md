# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/profile-report-tables` (T003).
- Spec: `specs/018-denunciar-perfiles/spec.md`, approved with its plan on 2026-12-16. What is left of 011 and 012 waits for the
  owner's accounts and decisions.
- Last task done: T003 of 018, migration `0031_profile_reports` (only adds). Rehearsed on a copy of the local database. Nothing
  writes to the new tables yet.
- Next task: T004, tell "visible" apart from "switched on" for a sitter (D5) and apply `profile_measure` to every public way. After 018, the
  owner was offered a spec 019 for the photo gallery of the sitter, left over from 015.
- `pnpm check`: passes on `feat/profile-report-tables` (app 85 tests, API 509). Browser journeys: last full run on 017 (55 pass, 1 skipped).
- Open problems:
  - With Stripe keys in `.env`, 2 journeys of `search.spec.js` fail (accepting needs the payouts set up). Run them as CI does:
    `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker
    compose up -d --wait`, then `pnpm --filter e2e e2e`. Afterwards, `docker compose up -d --wait` puts it back.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
