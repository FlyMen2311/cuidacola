# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/gallery-viewer` (019 T006).
- Spec: `specs/019-galeria-cuidador/spec.md`, approved by the owner on 2026-12-17; like its plan. What is left of
  011 and 012 waits for the owner's accounts and decisions.
- Last task done: T006 of 019: the gallery in the public page (`home-photos.tsx`) and its viewer (`viewer.tsx`). The sitter
  manages it in `/gallery`, opened from `/sitter`.
  The API is `/v1/me/gallery`, and `gallery` comes in `GET /v1/sitters/{id}`. **`main` must not be
  released until T007, T008, T009 and T009b are done**: the team cannot remove those photos yet, and their files stay when the account
  is erased. When T007 removes a photo, ban both sizes, and refuse them as the photo of the profile too. Build the images with
  `docker compose build` (no service name).
- Next task: T007, reports: the copy with the gallery, removing one or several, fingerprints, undo, emails (D8, D9, D10).
- `pnpm check`: passes on `feat/gallery-viewer` (app 109 tests, API 591). The 67 browser journeys pass with the settings of CI.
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
