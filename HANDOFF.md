# Handoff

- Branch: `feat/replies-in-export` (T012, PR open).
- Spec: `specs/016-sustituto-y-respuestas/`.
- Last task done: T012, replies in the data export and removed with the account; T008 to T011 merged (T011: `PUT /v1/admin/bookings/{id}/reviews/{direction}/reply/hidden`).
- Next task: T013 (rendered review at 360 px and desktop, accessibility, `pnpm check`), then T014 (docs). There is no admin screen for the hide action, only the endpoint; reports still go through the 011 booking report. T009 was not checked in a rendered screen yet; T013 covers it.
- `pnpm check`: typecheck, biome, API review/substitutes e2e (39) and app tests (77) pass locally; CI decides.
- Open problems: none known. Hiding a reply (`hidden_at`) has no panel action until T011.
- To verify by the next agent: CI green before merging; read `tasks.md` for T009 onward.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior changes.
