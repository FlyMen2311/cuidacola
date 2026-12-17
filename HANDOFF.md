# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `test/gallery-review` (019 T010).
- Spec: `specs/019-galeria-cuidador/spec.md`, approved by the owner on 2026-12-17; like its plan. What is left of
  011 and 012 waits for the owner's accounts and decisions.
- Last task done: T010 of 019, the review in the browser. The first photo of the public page took 5.3 s with 4G because the `Image` of
  React Native is empty in what the server sends; `components/ui/picture` is a real `img` on the web (0.8 s). Use it for whatever a public page
  shows first. The times are in `tasks.md`. Build the images with `docker compose build`: with a service name the containers keep the old
  code without saying so.
- Open problem: in a browser nothing makes a photo smaller before sending it, so those over 5 MB (48 megapixels) are refused and with slow 4G
  four take over two minutes. Making them smaller in the browser needs the owner's yes: it is not in the plan.
- Open problem: when the file store refuses to delete, it is only logged and the file stays (all photos, since 005). It needs a job
  that sweeps files nobody points at, with its own spec.
- Next task: T011, documentation and the queries of «Cómo se mide». It closes 019.
- `pnpm check`: passes on `test/gallery-review` (app 113 tests, API 620). The 69 browser journeys pass with the settings of CI.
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
