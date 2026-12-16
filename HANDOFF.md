# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `docs/close-016-amendment` (T023). Once merged, start the next one from `main`.
- Spec: 016 is done, amendment A included (T001 to T023). What is left of 011 and 012
  waits for the owner's accounts and decisions.
- Last task done: T023, the documentation.
- Next task: ask the owner. The candidate that does not need their accounts is writing spec 017, reporting the comment of a
  review, which they want before launch. Do not write code before the spec is approved.
- `pnpm check`: passes on `docs/close-016-amendment` (app 80 tests, API 418). Browser journeys: 51 pass, 1 skipped.
- Open problems:
  - With Stripe keys in `.env`, 2 journeys of `search.spec.js` fail (accepting needs the payouts set up). Run them as CI does:
    `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker
    compose up -d --wait`, then `pnpm --filter e2e e2e`. Afterwards, `docker compose up -d --wait` puts it back.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
