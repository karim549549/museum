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

## 3. Walking pose (owner decision, 2026-12-22)
The visitor stands well back from the wall and faces it head-on, like standing in the middle of a gallery.
- Distance to the wall: enough to see about 4 works (1.6 on a portrait phone), clamped to 4..1.45R. In small rooms this puts the camera behind the room centre. Never closer than 2.2 to the centre (the bench).
- Camera at `point(pos, R - d, EYE)`, looking at `point(pos, R, HANG)`. FOV 60 (portrait 75).
- Walking orbits around the centre.

## 4. Scroll, keys, swipe
- Wheel: `target += delta * (0.0108 / R)` radians. Use deltaX if larger; multiply line-mode deltas by 16. No limits, so the room loops both ways.
- Stops = the title (START = 0), each work centred (`slotAngle(i+1)`), and the exit door.
- Arrows, PageUp/Down, Space: go to the next or previous stop. Enter: open the centred work.
- Swipe: lock the axis after 8 px. `target = start - drag * UNIT / (0.6 * max(240, axisLength))`, clamped to ±1.6 UNIT. On release, if moved more than 0.08 UNIT go to the next stop that way, else return.

## 5. Cursor look (mouse only)
`mx, my` = pointer from -1 to 1. Ignore the top 76 px and bottom 84 px.
- Small look only: yaw `-clamp(mx, ±0.34) * 0.3`, pitch `-my * 0.1`. The old turn-to-wall pose is gone: works are already faced head-on.
- Cursor: pointer over a work or the door, zoom-in over the open one.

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

## 11. Exit door (owner decision, 2026-12-22)
A door sits in the gap between the last work and the title (`(N + 1.25) * UNIT`), with an EXIT sign. Click it, or press Enter when it is centred:
- The walk snaps to the door; the camera walks up to it (`R - 1.3` from the centre, looking through it) over 1.5 s with smoothstep.
- The door leaf swings open (-1.9 rad, smoothstep, 0.25 s to 1.15 s) revealing bright light.
- A light veil (#f7f5f0) fades in over 0.7 s after 0.95 s; at 1.7 s the grid view opens and the veil fades out over 0.65 s.
- The grid view is styled as a gallery wall: framed works with soft light pools and label cards. "Back to the room" returns.

## 12. Room surfaces (owner decision, 2026-12-22)
- Walls: clean, smooth plaster (denoised bake, no grain).
- Floor: dark polished ceramic tiles with a soft, blurred live reflection, strongest at grazing angles (Fresnel).
- Ceiling: matte. Each work, the title and the door have a spotlight hanging from a ceiling track, aimed at them, with a faint beam. The baked light pools come from those exact positions.
