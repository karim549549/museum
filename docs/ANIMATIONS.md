# Animations

## Easing rule
Almost everything is damped, not timed:
```js
value = THREE.MathUtils.damp(value, target, rate, dt); // = value + (target-value)*(1-exp(-rate*dt))
```
Changing the target reverses or redirects the motion smoothly. Clamp `dt` to 0.05 s. With reduced motion, jump straight to the target.

## Each frame
1. Read input into `target`.
2. `pos = damp(pos, target, 4.2)` (touch: 6.5).
3. Work out the wanted camera pose (the "rig").
4. Ease the real camera to the rig: position `lerp` and rotation `slerp` with factor `1-exp(-rate*dt)`, rate 9 walking, 3.4 when a work is open.

## 1. Loading screen
- Full screen #dddcd8: a ring with a small floor plan, the name, "Opening the gallery".
- Ring shows progress from `THREE.DefaultLoadingManager`; before loading starts it creeps to 40% over 15 s. Progress changes ease over 0.5 s.
- Ends when the first textures are in, or after 9 s. Fades out, then is removed.

## 2. Zoom-in intro
Once per session (`sessionStorage`). Skip when returning from our own pages, using Back, or returning from Pinterest.
- Start position: angle `START + π + 0.42`, radius `0.78R`, height 1.5. Look at angle+π, radius R, height 4.4 (up across the room).
- A veil #d9d8d4 fades out over 1.1 s after 3 rendered frames.
- Hold 1.3 s, then fly 4.2 s.
- Path: quadratic Bezier from start to the walking pose; control point = midpoint direction at radius `0.48R`, height 1.55.
- Position uses `e = u<.5 ? 4u³ : 1-(-2u+2)³/2`.
- Rotation: `slerp(startQ, endQ, ease(clamp((u-0.12)/0.88)))`.
- Field of view 54° to 60° (portrait stays 88°).
- Header, hints and map stay hidden until the end.
- Click, key or wheel does not cut it: the clock runs 6x faster.
`START` is -0.44 rad (portrait -0.36).

## 3. Walking pose
- Landscape: camera at `point(pos, Rwalk, EYE)`, looking at `point(pos+0.42, R, EYE+0.1)`, FOV 60.
- Portrait: radius `Rwalk-1`, look ahead 0.34, FOV 88.

## 4. Scroll, keys, swipe
- Wheel: `target += delta * (0.0108 / R)` radians. Use deltaX if larger; multiply line-mode deltas by 16. No limits, so the room loops both ways.
- Stops = START, each work (`slotAngle(i+1) - 0.06`).
- Arrows, PageUp/Down, Space: go to the next or previous stop. Enter: open the centred work.
- Swipe: lock the axis after 8 px. `target = start - drag * UNIT / (0.6 * max(240, axisLength))`, clamped to ±1.6 UNIT. On release, if moved more than 0.08 UNIT go to the next stop that way, else return.

## 5. Cursor look (mouse only)
`mx, my` = pointer from -1 to 1. Ignore the top 76 px and bottom 84 px.
- Small look: yaw `-clamp(mx, ±0.34) * 0.3`, pitch `-my * 0.1 * (1-|look|)`.
- Turn to wall: if `-mx > 0.34`, `t = min(1, (-mx-0.34)/0.6)`, wanted look = `-t²(3-2t)`, else 0. `look` damps at rate 3.2.
- Side pose: face the nearest work (angle `pos+0.06`) head-on, at distance d from the wall so painting plus label fill 86% of the width and the painting at most 62% of the free height (d between 2.4 and 4.6; widen FOV, max 100°, if needed). Blend walking pose to side pose by `|look|`.
- When `|look| > 0.45`, fade other labels. When `> 0.6`, a click anywhere opens the faced work.
- Cursor: pointer over a work, zoom-in over the open one.
- Touch: after 0.55 s still near a work, turn to face it (rate 5.5).

## 6. Click a work (forward)
A click = pointer moved under 8 px. Find the work with R3F pointer events. Then together:
1. `target = pos = angle - 0.25` (nearest full turn); the camera easing hides the jump.
2. Camera: in front of the work along its normal, distance so it fills 80% of free height and 84% of free width (1.6 to 9), y lowered 0.05, rate 3.4 (about 1 s).
3. Shift the view with `camera.setViewOffset` so the work sits beside the panel (above it on phones), rate 4.
4. Spotlight: darken everything to 40% and keep a soft oval at 110% on the work (a small shader or an overlay plane with a hole), rate 3. It drifts with the cursor: ±0.45 sideways, ±0.3 up.
5. Panel: opacity 0.6 s after 0.15 s; slide 28 px, 0.8 s after 0.1 s, `cubic-bezier(.2,.7,.2,1)`.
6. Labels fade out. Push a history entry.
7. The panel's "View full catalog" is a normal link (`target="_blank" rel="noopener"`). The museum stays open behind it, so no leave animation.

## 7. Going back (reverse)
- Triggers: close button, Esc, browser Back, click on wall or name, scroll; swipe down on phones.
- `openIndex = -1`, `target = pos = angle - 0.25`. Camera, view shift and spotlight ease back at the same rates.
- Remove the panel after 0.56 s and return keyboard focus.
- Next/previous while open flies to the neighbour. If more than 2.2 slots away: close, travel, reopen.

## 8. Leaving to another page
Used for internal links only (to `/contact`). Camera moves back 1.6 and up 0.2 with smoothstep over 0.45 s while the canvas fades; then navigate.

## 9. Small ones
- Hints "Scroll to walk the room" and "Click a painting" fade (0.8 s) on first input.
- Mini map: 52 px circle, grows 2.6x on hover (0.35 s); its dot turns with `pos`; click a point to open that work.
- Phone held upright: after the first frame, an icon rotates 0° to -90° (1.5 s loop, `cubic-bezier(.6,0,.3,1)`, still for the first 18% and last 42%). Gone after 3 s, on tap, or on rotate.
- Contact form fades in 0.35 s and rises 12 px.

## 10. Grid view
Thumbnail grows into the large view over 0.48 s (`cubic-bezier(.2,.7,.2,1)`), shrinks back on close. Text lines rise 40 ms apart (0.45 s). Next/previous cross-fade 0.3 s.
