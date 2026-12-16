# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/how-reviews-work` (T008).
- Spec: `specs/017-denunciar-valoraciones/spec.md`, approved on 2026-12-16 with its plan. 016 is done. What is left of 011 and 012 waits for the owner's
  accounts and decisions.
- Last task done: T008, `reviews/reviews-explained.tsx`, next to any list of reviews. Each sentence has to match what the API
  does; change both together. The panel does not show reports of reviews until T009: do not release before it.
- Next task: T009, the panel tab with both queues.
- `pnpm check`: passes on `feat/how-reviews-work` (app 83 tests, API 481). Browser journeys: last full run on 016 (51 pass, 1 skipped).
- Open problems:
  - With Stripe keys in `.env`, 2 journeys of `search.spec.js` fail (accepting needs the payouts set up). Run them as CI does:
    `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker
    compose up -d --wait`, then `pnpm --filter e2e e2e`. Afterwards, `docker compose up -d --wait` puts it back.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
