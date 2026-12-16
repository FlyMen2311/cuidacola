# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `test/reply-journeys` (T022).
- Spec: `specs/016-sustituto-y-respuestas/`, amendment A (approved). T001 to T022 are ticked; T023 is left.
- Last task done: T022, two journeys in `e2e/tests/reply-reports.spec.js`, with the accessibility audit. They use the local
  database to move a booking to the past and to name an administrator.
- Next task: T023, documentation: roadmap, `docs/competencia.md`, `docs/arquitectura.md` and a note in spec 011 FR-001.
- `pnpm check`: passes on `test/reply-journeys` (app 80 tests, API 418). Browser journeys: 51 pass, 1 skipped.
- Open problems:
  - With Stripe keys in `.env`, 2 journeys of `search.spec.js` fail (accepting needs the payouts set up). Run them as CI does:
    `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker
    compose up -d --wait`, then `pnpm --filter e2e e2e`. Afterwards, `docker compose up -d --wait` puts it back.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
