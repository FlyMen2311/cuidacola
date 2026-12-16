# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `test/review-report-journeys` (T011).
- Spec: `specs/017-denunciar-valoraciones/spec.md`, approved on 2026-12-16 with its plan. 016 is done. What is left of 011 and 012 waits for the owner's
  accounts and decisions.
- Last task done: T011, journeys for reported reviews (`e2e/tests/review-reports.spec.js`, shared steps in `reviews.js`), seen at
  360 and 1280 px. They found that a decided file in the panel could not be scrolled by keyboard: fixed in its four tabs (`file-pane.tsx`).
- Next task: T012, documentation of 017, and close the spec.
- `pnpm check`: passes on `test/review-report-journeys` (app 85 tests, API 484). Browser journeys: full run, 55 pass, 1 skipped.
- Open problems:
  - With Stripe keys in `.env`, 2 journeys of `search.spec.js` fail (accepting needs the payouts set up). Run them as CI does:
    `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker
    compose up -d --wait`, then `pnpm --filter e2e e2e`. Afterwards, `docker compose up -d --wait` puts it back.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
