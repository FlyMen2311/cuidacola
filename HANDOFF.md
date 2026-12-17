# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `test/simple-screens-privacy` (T011b of 020, done). T001 to T011 are merged (#158, #160 to #169).
- Spec: `specs/020-pantallas-simples/spec.md`, approved by the owner on 2026-12-17; like its plan. What is left of
  011 and 012 waits for the owner's accounts and decisions.
- Last task done: T011b of 020, the security and privacy review: nothing leaked. It added tests (photos of the home of who is hidden,
  suspended or off; who learns the postal code; the terms before paying) and a note in `docs/produccion.md`: the proxy in front must
  not log what goes after `?`. Who blocks someone still finds them in the search, as since 011: a block stops requests.
- Before: T011: the photos of the home are a grid (`photo-grid.tsx`), and touching one opens a sheet to move, describe or
  remove it (`photo-sheet.tsx`). `components/ui/sheet.tsx` came out of the menu: beside its button, or in the middle of a desktop.
  Closing the sheet saves the description that was being written.
  Switches, checkboxes and chips answer to the space bar on the web (`space-key.tsx`). The hand made radios do not yet (stars,
  dispute, reasons, view toggle, team panel): for T012.
  In the app (not in a browser) the search loads the photos of all the cards of a page at once: still to do, see D2 and T012.
  Build the images with `docker compose build`: with a service name the containers keep the old code without saying so.
- Open problem: when the file store refuses to delete, it is only logged and the file stays (all photos, since 005). It needs a job
  that sweeps files nobody points at, with its own spec.
- Next task: the owner asked for animations where they help (2026-12-17): an amendment of 020, before T012 (full review).
- `pnpm check`: passes on `test/simple-screens-privacy`; the 76 browser journeys passed in T011 and those of the search again here. T011 was looked at from 360 to 1920 px and on the Android
  emulator with the keyboard open. Heights at 360 px for T012: gallery with 8 photos 2900 to 940 px; offer 1532 to 1426 with one
  service; account 1120 to 623 (owner) and 1236 to 721 (sitter); «Editar perfil» 792 to 1096; a finished booking 837. The payout
  box under the rows of the account needs Stripe and was not seen.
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
