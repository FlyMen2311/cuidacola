# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/admin-replies` (T020).
- Spec: `specs/016-sustituto-y-respuestas/`, amendment A (approved). T001 to T020 are ticked; T021 to T023 are left.
- Last task done: T020, the admin tab "Respuestas" (`apps/app/src/features/admin/replies.tsx`), tried in the browser at 1280 px
  with two administrators.
- Next task: T021, personal data: reports in the export, gone with the account, and name and email without an account erased
  6 months after the decision.
- `pnpm check`: passes on `feat/admin-replies` (app 80 tests, API 415).
- Open problems:
  - T022 still has to try in the browser: the report form when the session has ended, and the report of a booking, which now
    shares its list of reasons.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
