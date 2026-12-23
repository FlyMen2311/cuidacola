# Handoff

Only what is current, 5 KB at most. What is finished is in `docs/handoff-archive.md`: open it only when needed.

- Branch: `feat/clear-mails` (044, all its tasks): its PR waits for the CI, then it is merged. Nothing else waits.
- Spec: 044 «Correos que se entienden», approved. None in progress after it.
- Last task done: 044 T001 to T003. Every mail of a booking says which one it is; the sitter gets one when it is paid.
- Next task: the in-depth review, web and phone, ease of use first; what is visible needs an approved spec. Seen and not done: nobody
  is told when a request lapses without an answer (left out of 044; it needs to store what was told).
- To know: the emulator may start from an old snapshot, with an old app («Cannot find native module 'ExpoCrypto'»): install
  `apps/app/android/app/build/outputs/apk/debug/app-debug.apk` again. `apps/api/test/database-hung.e2e.spec.ts` measures time and can fail with the computer very busy; alone it passes.
- Waiting for the owner: the mail provider (`specs/012-lanzamiento/correo.md`);
  legal texts, Apple sign-in, the five-person test, a real phone, the launch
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
  - `reply-reports.spec.js` once waited more than 5 s under heavy load; alone it passes.
  - Without JavaScript the page of a sitter used a system font (seen in 020; not looked at since the fonts changed).
- Also to verify: 035 with a real screen reader and on Android.
- To verify by the next agent: the result of 025 on a real phone; the mockup's photos per step of «Cómo funciona» were left as
  icons (real photos live only in the demo data).
- Rules and how to run things: `CLAUDE.md`, `docs/git.md`, `docs/instalacion.md`.
