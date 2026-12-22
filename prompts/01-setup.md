# 01. Project setup

Read first: `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`

## Task
1. Create a Next.js app (TypeScript, App Router) with `output: 'export'` and unoptimised images. Add `three`, `@react-three/fiber`, `@types/three`.
2. Create the folder structure from ARCHITECTURE.
3. Use the provided `content/works.json` as it is. Generate a plain placeholder cover for each entry (title on a soft colour, 480 and 1600 px wide webp, at the listed shape). Do not download Pinterest images. Hide an empty description.
4. Write `layout.ts` with every formula in ARCHITECTURE, typed, plus unit tests for 4, 8 and 40 works.

## Done when
- `npm run build` succeeds and produces a static `out/` folder.
- Layout tests pass.
