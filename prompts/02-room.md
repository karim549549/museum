# 02. Build the room

Read first: `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/ANIMATIONS.md`

## Task
1. Full-screen `<Canvas flat>` on `/`, loaded client-side only.
2. Room from code: open cylinder wall seen from inside, disc floor, ring ceiling with a round skylight, round bench (radius 1.6, height 0.45) in the middle, thin warm light strip where wall meets floor.
3. Fake the lighting with gradient textures drawn on a 2D canvas: wall lighter around eye height, a soft pool above each work, a soft shadow behind each work. Scene fog #bfbeba.
4. Hang each work as a plane on a shallow box. Add a label card beside it (title, year) drawn on a canvas texture, and the portfolio title in slot 0.
5. Keep all room surfaces in one component so prompt 07 can swap them for a baked model.

## Done when
- With 4, 8 and 40 works nothing overlaps or clips into the wall.
- You took screenshots from the walking pose and checked them.
