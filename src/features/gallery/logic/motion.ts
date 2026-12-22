export const TAU = Math.PI * 2;
/** The walk starts at the title (slot 0), using the same stop offset as the works. */
export const START = -0.06;
export const START_PORTRAIT = -0.06;

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Frame-rate independent smoothing. dt is clamped to 0.05 s. */
export function damp(value: number, target: number, rate: number, dt: number) {
  const d = Math.min(dt, 0.05);
  return value + (target - value) * (1 - Math.exp(-rate * d));
}

/** Add whole turns to `value` so it lands as close as possible to `reference`. */
export function nearestTurn(value: number, reference: number) {
  return value + TAU * Math.round((reference - value) / TAU);
}

export function wheelToRadians(deltaY: number, deltaX: number, deltaMode: number, radius: number) {
  let d = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
  if (deltaMode === 1) d *= 16;
  return d * (0.0108 / radius);
}

/** Stop angles inside one turn: the start, each work (slot angle - 0.06) and the exit door. */
export function stopAngles(unit: number, count: number, portrait = false) {
  const stops = [portrait ? START_PORTRAIT : START];
  for (let i = 0; i < count; i++) stops.push((i + 1) * unit - 0.06);
  stops.push((count + 1.25) * unit - 0.06);
  return stops;
}

/** Next stop strictly ahead (dir 1) or behind (dir -1) of `current`. Loops both ways, or stays at the ends when `loops` is false. */
export function nextStop(current: number, dir: 1 | -1, stops: number[], loops = true) {
  const eps = 1e-3;
  let best = dir === 1 ? Infinity : -Infinity;
  if (!loops) {
    for (const s of stops) {
      if (dir === 1 && s > current + eps && s < best) best = s;
      if (dir === -1 && s < current - eps && s > best) best = s;
    }
    return Number.isFinite(best) ? best : clampWalk(current, stops);
  }
  const k0 = Math.floor(current / TAU);
  for (let k = k0 - 1; k <= k0 + 1; k++) {
    for (const s of stops) {
      const c = s + k * TAU;
      if (dir === 1 && c > current + eps && c < best) best = c;
      if (dir === -1 && c < current - eps && c > best) best = c;
    }
  }
  return best;
}

/** Keep a walk target between the first and last stop (rooms that do not loop). */
export function clampWalk(value: number, stops: number[]) {
  return clamp(value, Math.min(...stops), Math.max(...stops));
}

/** Closest stop to `current` (used to snap). */
export function nearestStop(current: number, stops: number[], loops = true) {
  let best = stops[0];
  let bd = Infinity;
  const k0 = loops ? Math.floor(current / TAU) : 0;
  const span = loops ? 1 : 0;
  for (let k = k0 - span; k <= k0 + span; k++)
    for (const s of stops) {
      const d = Math.abs(s + k * TAU - current);
      if (d < bd) {
        bd = d;
        best = s + k * TAU;
      }
    }
  return best;
}

/** Live target while dragging. drag is pixels along the locked axis, axisLength the viewport size on that axis. */
export function swipeTarget(start: number, drag: number, axisLength: number, unit: number) {
  const raw = start - (drag * unit) / (0.6 * Math.max(240, axisLength));
  return clamp(raw, start - 1.6 * unit, start + 1.6 * unit);
}

/** On release: 1 / -1 to go to the next stop that way, 0 to return. */
export function swipeRelease(target: number, start: number, unit: number): -1 | 0 | 1 {
  const moved = target - start;
  if (Math.abs(moved) > 0.08 * unit) return moved > 0 ? 1 : -1;
  return 0;
}

/** Wanted `look` (-1..0) for a pointer x of -1..1. Left side turns to the wall. */
export function lookWanted(mx: number) {
  if (-mx > 0.34) {
    const t = Math.min(1, (-mx - 0.34) / 0.6);
    return -t * t * (3 - 2 * t);
  }
  return 0;
}

/** Index of the work nearest to `angle` (works sit at slot i + 1). */
export function nearestWork(angle: number, unit: number, count: number) {
  let best = 0;
  let bd = Infinity;
  for (let i = 0; i < count; i++) {
    const a = (i + 1) * unit;
    const d = Math.abs(nearestTurn(a, angle) - angle);
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

export const smoothstep = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
