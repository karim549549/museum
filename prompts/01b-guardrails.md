# 01b. Guardrails (run right after 01)

Read first: `AGENTS.md`, `docs/WORKFLOW.md`, `docs/ARCHITECTURE.md`

## Task
1. Add ESLint, Prettier and Vitest. Add `npm run verify`: type check, lint, tests, build.
2. Add a lint rule for the import boundaries in ARCHITECTURE.
3. Add a Claude Code `Stop` hook in `.claude/settings.json` that runs `verify` and exits with code 2 on failure. Skip it when `stop_hook_active` is true, to avoid loops.
4. Add `.github/workflows/ci.yml` running `npm ci` and `npm run verify` on pull requests.
5. Give me the steps to protect `main` on GitHub.

## Done when
- A deliberate type error and a forbidden import both fail `verify`. Then remove them.
- CI passes on a first pull request.
