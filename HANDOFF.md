# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/offer-switches` (T010 of 020, done). T001 to T009 are merged (#158, #160 to #167).
- Spec: `specs/020-pantallas-simples/spec.md`, approved by the owner on 2026-12-17; like its plan. What is left of
  011 and 012 waits for the owner's accounts and decisions.
- Last task done: T010 of 020: the offer has a switch for each service and only what is on asks for a price (`service-prices.tsx`; the
  API is the same). `ChipGroup` has `oneLine` for the days. Switches, checkboxes and chips now answer to the space bar on the web
  (`space-key.tsx`). The hand made radios do not yet (stars, dispute, reasons, view toggle, team panel): for T012.
  In the app (not in a browser) the search loads the photos of all the cards of a page at once: still to do, see D2 and T012.
  Build the images with `docker compose build`: with a service name the containers keep the old code without saying so.
- Open problem: when the file store refuses to delete, it is only logged and the file stays (all photos, since 005). It needs a job
  that sweeps files nobody points at, with its own spec.
- Next task: T011 of 020 (the photos of the home in a grid, D11), on a new branch from `main`.
- `pnpm check`: passes on `feat/offer-switches`, and so do the 76 browser journeys. T010 was looked at from 360 to 2560 px and on the
  Android emulator, where the account of a sitter was seen too. Heights at 360 px for T012: offer 1532 to 1426 px with one service;
  account 1120 to 623 (owner) and 1236 to 721 (sitter); «Editar perfil» 792 to 1096; a finished booking 837. The payout box under
  the rows of the account needs Stripe and was not seen.
- The owner asked (2026-12-17) if the web still has empty gaps: the account and the forms leave a lot of empty background from 1920 px.
  Nothing is decided.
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
