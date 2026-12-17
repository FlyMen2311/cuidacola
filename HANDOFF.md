# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `docs/020-simpler-screens`, on top of `docs/close-019` (#153) and `feat/gallery-lighter-photos` (#152). Merge them in that order: #152, #153, this one.
- Spec: `specs/019-galeria-cuidador/spec.md`, approved by the owner on 2026-12-17; like its plan. What is left of
  011 and 012 waits for the owner's accounts and decisions.
- Last task done: T011 of 019: documents, the exception of FR-012 and the queries of «Cómo se mide» (`docs/medidas.md`). 019 is closed.
  Build the images with `docker compose build`: with a service name the containers keep the old code without saying so.
- Open problem: in the installed app a photo of 48 megapixels is refused for being over 5 MB (seen on an Android emulator). Making it
  smaller needs `expo-image-manipulator` and an amendment of 019, which the product owner has to decide.
- Open problem: when the file store refuses to delete, it is only logged and the file stays (all photos, since 005). It needs a job
  that sweeps files nobody points at, with its own spec.
- Next task: the product owner approves or corrects spec 020 (`specs/020-pantallas-simples`, with a mock-up and 3 decisions). Then `/speckit-plan`. No code before.
- `pnpm check`: passes on `docs/close-019` (app 113 tests, API 620). Only documents change since the 71 browser journeys passed in T010b.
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
