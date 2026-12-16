# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/profile-report-mails` (T008).
- Spec: `specs/018-denunciar-perfiles/spec.md`, approved with its plan on 2026-12-16. What is left of 011 and 012 waits for the
  owner's accounts and decisions.
- Last task done: T008 of 018: the emails to who reports and to the sitter. Those about an undone measure go only to whoever led to it.
  The panel of appeals hides «ver la denuncia» when a suspension comes from a profile (`reportedProfileId`): T010 has to link it to the
  file. Do not release the button (T009) before the panel (T010).
- Next task: T009, the screen to report a profile and the notice to the sitter with what to change (the API does not give them the
  measure yet: `measure` in the plan). After 018, the
  owner was offered a spec 019 for the photo gallery of the sitter, left over from 015.
- `pnpm check`: passes on `feat/profile-report-mails` (app 85 tests, API 553). Browser journeys: last full run on 017 (55 pass, 1 skipped).
- Open problems:
  - With Stripe keys in `.env`, 2 journeys of `search.spec.js` fail (accepting needs the payouts set up). Run them as CI does:
    `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker
    compose up -d --wait`, then `pnpm --filter e2e e2e`. Afterwards, `docker compose up -d --wait` puts it back.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
