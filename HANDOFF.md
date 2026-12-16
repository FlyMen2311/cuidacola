# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/profile-report-personal-data` (T011).
- Spec: `specs/018-denunciar-perfiles/spec.md`, approved with its plan on 2026-12-16. What is left of 011 and 012 waits for the
  owner's accounts and decisions.
- Last task done: T011 of 018: `profileReports` and `measure` in the export, the copies of a profile and their photos erased with the account,
  and 6 months after the decision that closed their last report (`ProfileReports.forgetCopies`, every hour). The contacts are erased by
  `ReplyReports.forgetContacts`, which covers every `text_report`. Build the images with `docker compose build` (no service name).
- Next task: T012, review in a browser (360 px and desktop), journeys and accessibility: suspending, lifting a suspension and undoing a
  measure from the panel have no journey yet. After 018, the
  owner was offered a spec 019 for the photo gallery of the sitter, left over from 015.
- `pnpm check`: passes on `feat/profile-report-personal-data` (app 90 tests, API 560). Browser journeys not repeated: no screen changed since T010 (57 pass, 1 skipped).
- Open problems:
  - With Stripe keys in `.env`, 2 journeys of `search.spec.js` fail (accepting needs the payouts set up). Run them as CI does:
    `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker
    compose up -d --wait`, then `pnpm --filter e2e e2e`. Afterwards, `docker compose up -d --wait` puts it back.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
