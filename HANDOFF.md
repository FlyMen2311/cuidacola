# Handoff

- Branch: `feat/reply-notice` (T010, PR open).
- Spec: `specs/016-sustituto-y-respuestas/`.
- Last task done: T010, mail to the review's author when answered (T008 and T009 merged).
- Next task: T011 (report a reply, admin hides it), then T012 to T014. T009 was not checked in a rendered screen yet; T013 covers it.
- `pnpm check`: typecheck, biome, API review/substitutes e2e (39) and app tests (77) pass locally; CI decides.
- Open problems: none known. Hiding a reply (`hidden_at`) has no panel action until T011.
- To verify by the next agent: CI green before merging; read `tasks.md` for T009 onward.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior changes.
