# Cuidacola

Read `.specify/memory/constitution.md` first; it overrides everything else.
Architecture and stack: `docs/arquitectura.md`. Spec order: `docs/roadmap.md`.

- Talk to the product owner and write specs in Spanish; code and commits in English.
- One spec at a time. Do not start implementing before the spec is approved.
- Never commit on `main`: branch, Conventional Commits, pull request (`docs/git.md`).
- Toolchain via mise; verify with `pnpm check`.
- Add Expo packages with `pnpm exec expo install` inside `apps/app`; read `apps/app/AGENTS.md`.
- Styles use Tailwind classes (Uniwind) with tokens from `packages/design-tokens/theme.css`.
- Do not use subagents: search and work in the main conversation.
- Push with `--no-verify` only when the product owner allows it.
- After changing an endpoint or its schema, run `pnpm api:generate`; CI fails on a stale client.

## Skills

The rules above, the constitution and the specs win over any skill (Superpowers says the same of itself).

- Specs, plans and tasks live in `specs/NNN-name/`, in Spanish, as above. Do not write
  `docs/superpowers/specs` or `docs/superpowers/plans`, and do not create git worktrees: branch as in `docs/git.md`.
  From Superpowers use the method (test-driven development, systematic debugging, verification before
  claiming something is done, code review), not its document flow.
- `design-taste-frontend` (Taste Skill) is for marketing pages. Use it as a reference for the welcome screen and
  the public sitter page only. Never arm its finish gate (`gate.mjs --start`) on the app: its rules (one section
  per screen, a hero entrance, no captions, its own palettes and copy checks) do not fit app screens and would
  fight the tokens in `packages/design-tokens/theme.css`. It must not copy assets or write a palette into the app.
- The stack is Expo, not Next.js, and it runs on Docker Compose. Of the Vercel skills only
  `vercel-react-native-skills`, `vercel-composition-patterns` and `web-design-guidelines` apply; ignore the
  Next.js, deploy and Vercel CLI ones.
- Remotion, Archify and video skills are not part of this project.

## Handoff between agents

Several agents work on this repo (Claude Code, Antigravity, others). At the end of every task,
and whenever you are asked to stop:

1. Tick the finished items in the current `specs/NNN-*/tasks.md`.
2. Run `pnpm check` and write the result.
3. Update `HANDOFF.md`: branch, spec, last task done, next task, open problems, what to verify.
4. Commit with Conventional Commits on the current branch (never on `main`).
   When you start, read `HANDOFF.md` first and continue from "Next task".

Keep `HANDOFF.md` at 5 KB or less: when you update it, move what is finished, word for word, to the top of
`docs/handoff-archive.md`. Do not read the archive when you start; open it only when you need something from it.
