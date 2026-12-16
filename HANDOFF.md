# Handoff

- Folder: `~/Projects/cuidacola` inside WSL. Do not work in `/mnt/c/Projects/cuidacola`: it is the old copy.
- Branch: none in progress; start from `main`.
- Spec: `specs/016-sustituto-y-respuestas/`. All tasks T001 to T014 are ticked, with the two gaps below.
- Last task done: review of the 2026-12-13 Antigravity session (merged in #85, no problems found) and fix of the reply
  notice, which was sent when writing a review instead of when answering it (#91).
- Next task: agree with the owner how to close the two gaps; they change behavior, so they go through Spec Kit.
- `pnpm check`: passes in the new folder on the #91 branch (app 77 tests, API 383).
- Open problems:
  - Only the two parties can report a reply, through the report of the booking. Story 2.3 says "another person".
  - Hiding a reply is only an endpoint, with no screen, and it does not keep who hid it nor why.
  - A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
    `apps/api/dist` and regenerate if CI says the client is stale.
- To verify by the next agent: nothing pending.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.
