# Handoff

- Branch: `feat/report-reply` (T011, PR open).
- Spec: `specs/016-sustituto-y-respuestas/`.
- Last task done: T011, admin can hide a reply (`PUT /v1/admin/bookings/{id}/reviews/{direction}/reply/hidden`); T008 to T010 merged.
- Next task: T012 (account deletion and export include replies), then T013 and T014. There is no admin screen for the hide action, only the endpoint; reports still go through the 011 booking report. T009 was not checked in a rendered screen yet; T013 covers it.
- `pnpm check`: typecheck, biome, API review/substitutes e2e (39) and app tests (77) pass locally; CI decides.
- Open problems: none known. Hiding a reply (`hidden_at`) has no panel action until T011.
- To verify by the next agent: CI green before merging; read `tasks.md` for T009 onward.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior changes.
