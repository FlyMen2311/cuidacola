# Cuidacola

Read `.specify/memory/constitution.md` first; it overrides everything else.
Architecture and stack: `docs/arquitectura.md`. Spec order: `docs/roadmap.md`.

- Talk to the product owner and write specs in Spanish; code and commits in English.
- One spec at a time. Do not start implementing before the spec is approved.
- Never commit on `main`: branch, Conventional Commits, pull request (`docs/git.md`).
- Toolchain via mise; verify with `pnpm check`.
- Add Expo packages with `pnpm exec expo install` inside `apps/app`; read `apps/app/AGENTS.md`.
- Styles use Tailwind classes (Uniwind) with tokens from `packages/design-tokens/theme.css`.
- After changing an endpoint or its schema, run `pnpm api:generate`; CI fails on a stale client.
