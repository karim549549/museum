# 07. Pre-rendered lighting with Blender

Read first: `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`

## Task
Goal: replace the faked lighting with lighting rendered in Blender Cycles. Write `blender/bake_room.py`, run headless with `blender -b -P blender/bake_room.py`, with a `--quick` option (small textures, 16 samples). The owner has installed Blender; ask for its path if `blender` is not found.

### Geometry (use the numbers in ARCHITECTURE, read `content/works.json`)
- Blender is Z-up. A web point `(cos a*R, y, sin a*R)` is `(cos a*R, -sin a*R, y)` in Blender. Export glTF with Y-up on.
- Wall in two halves (0 to π, π to 2π), floor disc, ceiling ring, bench, a thin emissive strip at the wall base.
- A thin box where each painting hangs, so it casts a shadow. Do not export these boxes.
- Make UVs yourself: wall strips 0..1 along and up; floor and ceiling top-down.
- Surface normals must face into the room. Faces pointing away bake pure black.

### Materials and lights
- Plaster walls (near white, rough, fine noise bump), dark polished concrete floor, matte ceiling, woven fabric bench.
- A large disc area light above the skylight (cool white), a wide soft ceiling fill (warm white), one small area spotlight above each work and the title (warm), and the emissive strip.

### Bake
- Cycles, Combined bake, 128 samples, margin 4 px, one image per surface.
- Sizes: each wall half 4096x512, floor 2048x2048, ceiling 1024x1024, bench 1024x256. Phone set at half size.
- Tune light power until walls look bright but not clipped.

### Export
- After baking, give each object a material whose emission is its baked image and base colour black. Export `public/room/room.glb`.
- Compress images to WebP and keep the total under 1 MB if quality allows.

### In the web app
- Load with `GLTFLoader`; replace each material with `meshBasicMaterial({ map: material.emissiveMap })`, no tone mapping.
- Keep the code-drawn room as the fallback until the model loads.
- Floor reflection is optional and comes later.

## Done when
- `--quick` runs without errors and no image is all black (check pixel values).
- Screenshots before and after show the same layout: paintings line up with their shadows.
- Re-running after adding a work updates the room.
