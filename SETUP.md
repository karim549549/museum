# Setup: tools and skills

Commands were run in an empty folder on 2026-12-22 (except Blender items). They are for Claude Code; for another agent change `-a claude-code` and `--integration claude`.

## 1. Install on your machine
| Tool | Why | How |
| --- | --- | --- |
| Git | history and branches | git-scm.com |
| Node.js 20+ | Next.js and the skills installer | nodejs.org |
| uv | installs Spec Kit and the Blender bridge | docs.astral.sh/uv |
| Blender 4.2 LTS+ | lighting (prompt 07 only) | blender.org |

## 2. In the project folder
Spec-driven workflow (GitHub Spec Kit):
```bash
uvx --from git+https://github.com/github/spec-kit.git@v1.5.1 specify init --here --force --integration claude --script sh
```
React and design review:
```bash
npx skills@1.12.2 add vercel-labs/agent-skills --skill vercel-react-best-practices vercel-composition-patterns web-design-guidelines -a claude-code
```
Interface design and browser testing:
```bash
npx skills@1.12.2 add anthropics/skills --skill frontend-design webapp-testing -a claude-code
```
React Three Fiber:
```bash
npx skills@1.12.2 add EnzeD/r3f-skills --skill r3f-fundamentals r3f-geometry r3f-textures r3f-interaction r3f-animation r3f-loaders r3f-shaders -a claude-code
```

Next.js needs no skill: since 16.3, `next dev` writes agent rules that point to the docs bundled with your version. Keep that block and ours in `AGENTS.md`.

Then commit `.claude/`, `.specify/` and `skills-lock.json`, so every session uses the same versions.

## 3. Blender
No extra install is needed for the bake: the agent writes a script and runs Blender from the command line.

Optional, if you want the agent to drive an open Blender window (community project `ahujasid/blender-mcp`):
```bash
claude mcp add blender -e DISABLE_TELEMETRY=true -- uvx mcp-for-blender@2.7.0
```
```bash
uvx mcp-for-blender@2.7.0 install-addon
```
It lets the agent run any Python inside Blender, with no password on its local port. Save your file first, and close it when you are done.

## Before you trust a skill
Skills are instructions your agent follows with your permissions. Skim each `SKILL.md` and its scripts after installing and before updating. `r3f-skills` is a community repository with no license file that we saw.
