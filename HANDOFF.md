# Handoff

- Branch: `feat/review-replies-shown`, local only (not pushed). Its last commit is a WIP (`fb2306a`).
- Spec: `specs/016-sustituto-y-respuestas/` (approved; plan and tasks merged).
- Last task done: T007 (domain rules, `review_reply` table and `POST /v1/me/bookings/{id}/reviews/{direction}/reply`),
  merged in #82. T001 to T005 (substitutes) are done too.
- Next task: T008, show the reply under each review, then T009 (the reply box), T010 to T014 in `tasks.md`.
  T008 is half done on the branch above: repository, use case, schemas and controller are written, and two new
  e2e tests are in `apps/api/test/review-reply.e2e.spec.ts` (showing the reply, and hiding a hidden one).
- `pnpm check`: not run on the WIP branch. `main` was green in CI after #83.
- Open problems:
  - On the WIP branch, `drizzle-review-repository.ts` had two type errors (a missing `ShownReply` import and
    `about()` not `async`). They were being fixed with a `sed` that never ran; check them first.
  - The reviews response gained `reply` and `canReply`: run `pnpm api:generate` after it compiles, and update the
    app screens that read the review state (`apps/app/src/features/reviews`).
  - Moderation can hide a reply (`hidden_at`), but the panel action is T011 and does not exist yet.
- To verify by the next agent:
  - `pnpm --filter api typecheck`, then `pnpm exec vitest run test/review-reply.e2e.spec.ts` in `apps/api`.
  - Then `pnpm check`, and CI green before merging each PR.
- Rules to remember: no subagents (see the project memory), never commit on `main`, pushes may use
  `--no-verify` only when the owner says so, and the constitution (v1.4.0) says every change that alters behavior
  goes through Spec Kit.
