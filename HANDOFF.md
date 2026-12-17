# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/gallery-panel` (019 T008).
- Spec: `specs/019-galeria-cuidador/spec.md`, approved by the owner on 2026-12-17; like its plan. What is left of
  011 and 012 waits for the owner's accounts and decisions.
- Last task done: T008 of 019: the panel shows the gallery as it was reported and as it is now and chooses which photos go, alone or with the
  other measures; the sitter reads why in `/account` and closes the notice (`POST /v1/me/measure/seen`). **`main` must not be released until
  T009 and T009b are done**: the gallery is not in the data export, and its files and those of its copies stay when the account or the
  copy is erased. Build the images with `docker compose build` (no service name).
- Next task: T009, personal data: `gallery` in the export, and erasing the files of the gallery and of its copies with the account
  (`DrizzleAccountStore.erase`) and after 6 months (`forgetCopies`, which only looks at `profile_copy.photo_key` now).
- `pnpm check`: passes on `feat/gallery-panel` (app 113 tests, API 608). The 69 browser journeys pass with the settings of CI.
- Open problems:
  - Where the code does not meet the constitution yet: money movements have no append-only ledger (II: `payment` is updated in place and goes
    with the booking), 13 specs have no plan (I), only 012 has a task for its security review, and `main` is not protected on GitHub.
  - With Stripe keys in `.env`, 2 journeys of `search.spec.js` fail (accepting needs the payouts set up). Run them as CI does:
    `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker
    compose up -d --wait`, then `pnpm --filter e2e e2e`. Afterwards, `docker compose up -d --wait` puts it back.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: the coherence review of 019 (`/speckit-analyze`) changed its documents, and the owner approved
  them. 13 older specs have no `plan.md`: 003, 005 to 015 and 008b.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
