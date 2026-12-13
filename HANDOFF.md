# Handoff

- Branch: `feat/review-replies-shown` (T008, PR open).
- Spec: `specs/016-sustituto-y-respuestas/`.
- Last task done: T008, replies shown under each review (API `reply`/`canReply`, sitter page, booking screen).
- Next task: T009, the reply box (once, character counter, button disabled while sending); then T010 to T014.
- `pnpm check`: typecheck, biome, API review/substitutes e2e (39) and app tests (77) pass locally; CI decides.
- Open problems: none known. Hiding a reply (`hidden_at`) has no panel action until T011.
- To verify by the next agent: CI green before merging; read `tasks.md` for T009 onward.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior changes.
