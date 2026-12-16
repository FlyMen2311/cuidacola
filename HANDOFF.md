# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/reply-decisions` (T017)..
- Spec: `specs/016-sustituto-y-respuestas/`. All tasks T001 to T014 are ticked, with the two gaps below.
- Last task done: T017, the queue, the file and the decision (`reviews/adapters/admin-replies.controller.ts`). The route that
  hid an answer without a reason is gone.
- Next task: T018, the emails: to who reported (received, decided) and to the author when it is hidden or shown again.
  Send them after saving and log the failures, like `moderation-mails.ts`.
- `pnpm check`: passes on `feat/reply-decisions` (app 77 tests, API 408).
- Open problems:
  - Nobody is told of a decision until T018; the app has no button until T019 and no admin tab until T020.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
