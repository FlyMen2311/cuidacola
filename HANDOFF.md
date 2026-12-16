# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `017-denunciar-valoraciones`, documents only.
- Spec: `specs/017-denunciar-valoraciones/spec.md`, a draft. 016 is done. What is left of 011 and 012 waits for the owner's
  accounts and decisions.
- Last task done: the draft of spec 017.
- Next task: wait for the owner to answer the 3 decisions at the end of the spec and approve it; then write `plan.md` and
  `tasks.md`. Do not write code before that.
- `pnpm check`: passes on `main` after #102 (app 80 tests, API 418). Browser journeys: 51 pass, 1 skipped.
- Open problems:
  - With Stripe keys in `.env`, 2 journeys of `search.spec.js` fail (accepting needs the payouts set up). Run them as CI does:
    `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker
    compose up -d --wait`, then `pnpm --filter e2e e2e`. Afterwards, `docker compose up -d --wait` puts it back.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
