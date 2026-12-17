# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/result-card-home` (T004 of 020, done). T001 to T003 are merged (#158, #160, #161).
- Spec: `specs/020-pantallas-simples/spec.md`, approved by the owner on 2026-12-17; like its plan. What is left of
  011 and 012 waits for the owner's accounts and decisions.
- Last task done: T004 of 020: the card of the search shows the home with the face over it, and the price with its unit (`shown-price.ts`,
  which T005 has to use too). Over the map the card keeps the face. On a phone (app) the photos of all the cards of a page load at once;
  in a browser, only those in sight.
  `menu.tsx` and `row.tsx` (T001) are not used by any screen yet: their browser journeys come with T005 and T009. The dark veil over a
  photo (D12) comes with T005, the first screen with a photo on top.
  Build the images with `docker compose build`: with a service name the containers keep the old code without saying so.
- Open problem: when the file store refuses to delete, it is only logged and the file stays (all photos, since 005). It needs a job
  that sweeps files nobody points at, with its own spec.
- Next task: T005 of 020 (the page of a sitter, with the home first and «Denunciar» in the menu), on a new branch from `main`.
- `pnpm check`: passes on `feat/result-card-home` (app 133 tests, API 622), and so do the 74 browser journeys. T004 was looked at in 360,
  390, 768, 1280, 1920 and 2560 px and on the Android emulator.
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
