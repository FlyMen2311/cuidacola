# Handoff

Only what is current, 5 KB at most. What is finished is in `docs/handoff-archive.md`: open it only when needed.

- Branch: `docs/handoff-archive`, from `main`. No code waits: everything up to #302 is merged.
- Spec: 034 «Una pregunta que se oye», all its tasks done. None in progress.
- Last task done: the search reads the rating of each sitter by its index (spec 005; 1.75 s to 0.16 s with 11,500 sitters). Before it,
  a message read without a connection is told again (spec 007), and an old answer that arrives after a newer one no longer brings back
  what is no longer true (`hooks/use-latest.ts`; spec 033).
- Next task: 035 «Títulos que se reconocen», T001, once the owner approves it (draft in the local branch
  `docs/035-headings`), and the in-depth review, web and phone, ease of use first; what is visible needs an approved spec.
- Waiting for the owner: 035; #174 and #230 of dependabot (#230 only fails because Biome 2.6.11 formats nine files in another way);
  the mail provider (`specs/012-lanzamiento/correo.md`); legal texts, Apple sign-in, the five-person test, a real phone, the launch
  tasks of 012; removing by hand the empty `C:\Projects\cuidacola`.
- Open problems:
  - On a phone, signing out without a connection signs out of the device anyway (Better Auth wipes it first); the session stays in
    the server until it expires (7 days). On the web it is not closed, and it is said.
  - The ledger (022) cannot top up an entry written too short: a `correction` only subtracts and `(reference, kind)` is unique.
    No path writes other figures than the payment's, so it should not happen; if it does, it needs a decision (another spec).
  - The API connects to PostgreSQL as the superuser that owns the tables: it could switch off the append-only triggers
    (`ledger_entry`, `dispute_decision`, `report_decision`, `appeal_decision`, `text_decision`) without a migration. See T008 of 022.
  - Where the code does not meet the constitution yet: the approved plans of 003–015 list their own gaps (I, IV), only 012 and
    022 have a task for their security review, and `main` is not protected on GitHub (the owner waits on it).
  - The local database holds 20,000 test profiles in 46006, and the audits of the team panel take up to 5 s there: under load they fail.
    CI starts empty.
  - `reply-reports.spec.js` once waited more than 5 s under heavy load; alone it passes.
  - Without JavaScript the page of a sitter used a system font (seen in 020; not looked at since the fonts changed).
- To verify by the next agent: the result of 025 on a real phone; the mockup's photos per step of «Cómo funciona» were left as
  icons (real photos live only in the demo data).
- Known only from here, until the owner says where they go:
  - Browser journeys: start the API as CI does, or 2 of `search.spec.js` fail with Stripe keys in `.env`: `AUTH_RATE_LIMIT=false
    API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker compose up -d --wait`.
  - A journey that fails only in CI: `gh run download <run>` brings its trace. `__d is not defined` is Docker changing the network:
    do not run `pnpm check` at the same time.
  - CI says the API client is stale and here it passes: delete `apps/api/dist` and regenerate.
  - `docker compose build` without a service name: with one, the containers kept the old code.
  - Anything that moves has to be looked at in both, web and Android.
  - Android emulator slow or «isn't responding» after hours: close it and open it again.
  - A staging database with old test payments (`sim_e2e`) would fail in migration 0033.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
