# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/reply-report-screen` (T019).
- Spec: `specs/016-sustituto-y-respuestas/`, amendment A (approved). T001 to T019 are ticked; T020 to T023 are left.
- Last task done: T019, "Denunciar" under each answer (`apps/app/src/features/reviews/reply-report-form.tsx`), tried in the
  browser at 360 and 1280 px with and without an account.
- Next task: T020, the admin tab: queue, file, decision and the mark for over 48 hours. The API is ready (T017).
- `pnpm check`: passes on `feat/reply-report-screen` (app 80 tests, API 415).
- Open problems:
  - There is no admin tab until T020. The reason an administrator writes is emailed as it is to the
    author and to who reported: the tab must say so, and ask not to name who reported.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
