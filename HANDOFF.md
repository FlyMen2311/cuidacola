# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/booking-one-action` (T008 of 020, done). T001 to T007 are merged (#158, #160 to #165).
- Spec: `specs/020-pantallas-simples/spec.md`, approved by the owner on 2026-12-17; like its plan. What is left of
  011 and 012 waits for the owner's accounts and decisions.
- Last task done: T008 of 020: a booking says how it is in one sentence and has one thing to do (`next-step.ts`), what was agreed is in one box,
  and cancelling, disputes, reporting and blocking are in «Ayuda con esta reserva». `components/ui/fold.tsx` is the line that opens.
  The payment is now `features/payments/booking-money.tsx`. A dispute that is not settled stays at the top, out of the help.
  «Cuenta» still has the button about pending requests: T009 takes it out.
  In the app (not in a browser) the search loads the photos of all the cards of a page at once: still to do, see D2 and T012.
  `row.tsx` (T001) is not used by any screen yet: its browser journey comes with T009.
  Build the images with `docker compose build`: with a service name the containers keep the old code without saying so.
- Open problem: when the file store refuses to delete, it is only logged and the file stays (all photos, since 005). It needs a job
  that sweeps files nobody points at, with its own spec.
- Next task: T009 of 020 («Cuenta» with rows, and the photo in the profile, D9), on a new branch from `main`.
- `pnpm check`: passes on `feat/booking-one-action` (app 169 tests, API 623), and so do the 76 browser journeys. T008 was looked at in 360,
  768, 1280 and 1920 px and on the Android emulator. A finished booking is 837 px high at 360 px: T012 compares it with before.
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
