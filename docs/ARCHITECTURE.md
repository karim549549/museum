# Architecture

## Style: feature-based (Next.js App Router)
`app/` holds routes only, each feature holds its own components and logic, `shared/` holds what two or more features use.

Why not the others: type-based is fine for a small site but scatters the gallery across folders; Feature-Sliced Design, Clean and Modular add layers this project does not need; Atomic Design only organises UI pieces.

## Structure
```
content/works.json
public/works/                    images (webp, 480 and 1600 px wide)
public/room/                     room.glb (added by prompt 07)
src/
  app/                           routes only, no logic
    layout.tsx                   fonts, metadata, shell
    page.tsx                     /            -> <GalleryScreen />
    contact/page.tsx             /contact     -> <ContactForm />
    not-found.tsx  sitemap.ts
  features/
    gallery/
      GalleryScreen.tsx          picks 3D room or grid; loads the canvas on the client only
      scene/                     Room.tsx, Painting.tsx, WallLabel.tsx, CameraRig.tsx
      ui/                        Panel.tsx, Loader.tsx, Hints.tsx, MiniMap.tsx, RotateHint.tsx
      grid/                      Grid.tsx, Lightbox.tsx
      logic/                     layout.ts, stops.ts, look.ts (pure, tested)
      input.ts  store.ts  index.ts
    contact/                     ContactForm.tsx, submit.ts, index.ts
  shared/
    content/                     loadWorks.ts, types.ts
    ui/                          Button.tsx, Header.tsx, Footer.tsx
    lib/                         small helpers
```

## Rules
- Import direction: `app` -> `features` -> `shared`. Features never import each other.
- Outside a feature, import only from its `index.ts`.
- `logic/` imports only `shared`: no React, no three.js.
- Server components by default. Add `'use client'` to the canvas, input, form and other interactive parts only.
- Tests sit next to the file: `layout.test.ts`.

## Data (`content/works.json`, one entry per catalog)
```json
{ "title": "Name", "subtitle": "One line",
  "works": [ { "slug": "catalog-01", "title": "Catalog name", "image": "/works/catalog-01.webp",
               "w": 1600, "h": 1200, "description": "One or two lines.",
               "link": "https://www.pinterest.com/<user>/<board>/" } ] }
```
`link` is required and must be an https Pinterest address; check it at build time. Cover images are files supplied by the designer and stored in the repo. Do not scrape Pinterest.

## Layout maths (`layout.ts`)
```
N      = number of works
HANGS  = N >= 24 ? N : N * round(24 / N) // hanging places: works repeat in order until the wall is full
UNITS  = HANGS + 2.5                    // title slot + hangs + the door gap
SPACING = 4.27                          // metres between works (measured in the reference gallery)
R      = max(18, UNITS * SPACING / 2π)  // wall radius (reference room: 18 m)
UNIT   = 2π / UNITS                     // angle per slot; the wall is full, walking loops
Rwalk  = R - 4.1                        // camera path, 4.1 m off the wall (see ANIMATIONS.md §3)
SPOT_OFFSET = (H - 0.35 - HANG) * tan 30° // ceiling spots, museum 30° rule
H = 5.6, EYE = 1.6, HANG = 1.68
SKY_R  = 0.28 * R                       // skylight radius
slotAngle(s) = s * UNIT                 // title is slot 0, hang i is slot i+1, showing work i % N
point(a, r, y) = (cos a * r, y, sin a * r)

painting height = aspect < 1 ? 1.9 : min(1.72, 2.15 / aspect)
painting width  = height * aspect        // aspect = w / h
```
A painting sits on the wall at `slotAngle(i+1)`, height HANG, facing the centre (`rotation.y = -π/2 - angle`), pulled in enough that its corners do not sink into the curved wall.

## State
One small store: `pos`, `target` (angles), `look` (-1..0), `openIndex` (-1 = none), `introT`, `mode` ('room' or 'grid').

## Performance
- `dpr` capped at 1.75 on touch, 2 elsewhere. Lower it by 0.25 if frames stay over 24 ms.
- Load 480 px images first, four at a time. Swap to 1600 px when within half a slot.
- Unlit materials only (`meshBasicMaterial`). No live lights or shadows.
- Set `<Canvas flat>` so colours are not tone-mapped.
