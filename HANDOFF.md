# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `docs/spec-018`.
- Spec: `specs/018-denunciar-perfiles/spec.md`, a draft waiting for the owner's approval and three answers. 016 and 017 are
  done. What is left of 011 and 012 waits for the owner's accounts and decisions.
- Last task done: draft of spec 018, to report the public profile of a sitter.
- Next task: once 018 is approved, its `plan.md` and `tasks.md`. Do not implement before that.
- `pnpm check`: passes on `docs/spec-018` (app 85 tests, API 484). Browser journeys: full run, 55 pass, 1 skipped.
- Open problems:
  - With Stripe keys in `.env`, 2 journeys of `search.spec.js` fail (accepting needs the payouts set up). Run them as CI does:
    `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker
    compose up -d --wait`, then `pnpm --filter e2e e2e`. Afterwards, `docker compose up -d --wait` puts it back.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
