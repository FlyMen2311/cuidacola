# Handoff

- Branch: `chore/review-replies-check` (T013 and T014, PR open).
- Spec: `specs/016-sustituto-y-respuestas/`. All tasks T001 to T014 are ticked.
- Last task done: T013 (checked in a browser at 360 px and desktop) and T014 (roadmap, competencia, arquitectura).
- Next task: none in 016. Open ideas: an admin screen to hide a reply (only the endpoint exists), a report button on the
  reply itself, and the items that need the owner (see `docs/lanzamiento-pasos.md`).
- `pnpm check`: runs in CI on every PR (check, containers, title); green on #89.
- Open problems: a stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI;
  delete `apps/api/dist` and regenerate if CI says the client is stale.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior changes.
