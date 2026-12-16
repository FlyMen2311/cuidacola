# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/reply-personal-data` (T021).
- Spec: `specs/016-sustituto-y-respuestas/`, amendment A (approved). T001 to T021 are ticked; T022 and T023 are left.
- Last task done: T021, personal data: `replyReports` in the export, and `ReplyReports.forgetContacts` every hour.
- Next task: T022, the last look in the browser, accessibility and a journey in `e2e/tests` for stories 3 and 4.
- `pnpm check`: passes on `feat/reply-personal-data` (app 80 tests, API 418).
- Open problems:
  - T022 still has to try in the browser: the report form when the session has ended, and the report of a booking, which now
    shares its list of reasons.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
