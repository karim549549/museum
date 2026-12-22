# 03. Walking and looking

Read first: `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/ANIMATIONS.md`

## Task
Build ANIMATIONS sections 3, 4 and 5 in `CameraRig.tsx` and `input.ts`, plus the hints and mini map from section 9. Put the pure maths (damping, stops, swipe, look curve) in functions with tests.

## Done when
- Scroll loops the room both ways and glides to a stop.
- Keys and swipe land exactly on works.
- Moving the cursor left turns to the wall; moving back returns.
- No React re-render happens every frame.
