# Standing rules

## Stack
- Next.js (App Router, TypeScript), static export. No backend, database or API routes.
- React Three Fiber on three.js. No other 3D or animation library.
- Hosting on Vercel free tier. Free services only.

## Read first
- `docs/PRD.md`: what we are building.
- `docs/ARCHITECTURE.md`: layout maths, data, file structure.
- `docs/ANIMATIONS.md`: every movement and its numbers. It is the source of truth.

## Lifecycle
- Follow `docs/WORKFLOW.md`: spec, approval, plan, tasks, code. Never skip to code.
- Work and push directly on `main` (owner decision, no branches or PRs).
- Write tests first for pure logic.
- Do not weaken a test, lint rule or hook to make it pass. Ask instead.

## Rules
- All content comes from `content/works.json`. Nothing about a work is hard-coded.
- The room must work with 4 to 40 works.
- Write our own code and textures. Do not download anything from other people's websites.
- Never call setState every frame. Keep moving values in refs and update them in `useFrame`.
- Interface elements (panel, hints, buttons) are HTML over the canvas, not 3D.
- Finish a prompt only when its "Done when" list passes. Say what you could not test.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
