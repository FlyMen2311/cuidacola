# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: `feat/reply-reports` (T015 and T016), on top of `016-denunciar-respuestas` (#94, the approved amendment A). Merge
  #94 first.
- Spec: `specs/016-sustituto-y-respuestas/`. All tasks T001 to T014 are ticked, with the two gaps below.
- Last task done: T016, `POST /v1/review-replies/{id}/reports`, with an account or without one.
- Next task: T017, the queue, the file and the decision for administrators; remove the route that hides without a reason.
  `decisionProblem` in `reviews/domain/reply-report.ts` and the `reply_decision` table are ready for it.
- `pnpm check`: passes on `feat/reply-reports` (app 77 tests, API 397).
- Open problems:
  - Reports can be made but nobody sees them until T017 and T020; the app has no button until T019.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
