# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/reply-mails` (T018).
- Spec: `specs/016-sustituto-y-respuestas/`, amendment A (approved). T001 to T018 are ticked; T019 to T023 are left.
- Last task done: T018, the emails (`reviews/application/reply-report-mails.ts`).
- Next task: T019, "Denunciar" on every answer in the app, on the sitter page and in the booking, with and without an account.
- `pnpm check`: passes on `feat/reply-mails` (app 77 tests, API 415).
- Open problems:
  - The app has no button until T019 and no admin tab until T020. The reason an administrator writes is emailed as it is to the
    author and to who reported: the tab must say so, and ask not to name who reported.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
