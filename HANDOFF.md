# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `docs/plan-019`.
- Spec: `specs/019-galeria-cuidador/spec.md`, approved by the owner on 2026-12-17; its plan and tasks wait for approval. What is left of
  011 and 012 waits for the owner's accounts and decisions.
- Last task done: plan and tasks of 019. Build the images with `docker compose build` (no service name).
- Next task: once the plan of 019 is approved, its T001. Do not write code before.
- `pnpm check`: passes on `docs/plan-019` (app 90 tests, API 561). Browser journeys: 61 pass, 1 skipped (011 T002c).
- Open problems:
  - With Stripe keys in `.env`, 2 journeys of `search.spec.js` fail (accepting needs the payouts set up). Run them as CI does:
    `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker
    compose up -d --wait`, then `pnpm --filter e2e e2e`. Afterwards, `docker compose up -d --wait` puts it back.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
