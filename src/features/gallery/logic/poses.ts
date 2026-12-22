import { clamp, START, START_PORTRAIT } from './motion';
import { EYE, HANG, LABEL_GAP, LABEL_WIDTH, point, slotAngle, type RoomLayout } from './layout';

export type V3 = [number, number, number];
export interface Pose {
  pos: V3;
  look: V3;
  fov: number;
}

const v = (p: { x: number; y: number; z: number }): V3 => [p.x, p.y, p.z];
const lerp3 = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/**
 * Where the visitor walks: about 4 m from the wall (5 on a portrait phone), looking ahead along the
 * curving wall, so the nearest work is large on the left and the next ones recede to the right.
 */
export function walkDistance(layout: RoomLayout, aspect: number) {
  const portrait = aspect < 1;
  const d = clamp(0.23 * layout.radius, 3.6, 4.4) + (portrait ? 1 : 0);
  const r = Math.max(2.2, layout.radius - d);
  return { r, fov: portrait ? 88 : 60 };
}

/**
 * The visitor stands 2.5 m back along the wall from the work at this stop and looks ahead along the
 * curve, turned so that work sits about 25° left of centre (12° on a portrait phone) and the next
 * works recede to the right, like a walk through a real gallery.
 */
export function walkPose(layout: RoomLayout, pos: number, aspect: number): Pose {
  const { r, fov } = walkDistance(layout, aspect);
  const camA = pos - 2.5 / layout.radius;
  const cam = point(camA, r, EYE);
  const work = point(pos + 0.06, layout.radius, EYE);
  const dx = work.x - cam.x;
  const dz = work.z - cam.z;
  const t = ((aspect < 1 ? 12 : 25) * Math.PI) / 180;
  // rotate the direction to the work by t towards the walking direction (increasing angle)
  const tangent = { x: -Math.sin(camA), z: Math.cos(camA) };
  let best = { x: dx, z: dz };
  let bestDot = -Infinity;
  for (const sign of [1, -1]) {
    const c = Math.cos(sign * t);
    const sn = Math.sin(sign * t);
    const d = { x: dx * c - dz * sn, z: dx * sn + dz * c };
    const dot = d.x * tangent.x + d.z * tangent.z;
    if (dot > bestDot) {
      bestDot = dot;
      best = d;
    }
  }
  return { pos: v(cam), look: [cam.x + best.x, EYE + 0.08, cam.z + best.z], fov };
}

/** Walking up to the exit door and looking through it. */
export function doorPose(layout: RoomLayout, angle: number): Pose {
  return {
    pos: v(point(angle, layout.radius - 1.3, EYE)),
    look: v(point(angle, layout.radius + 3, EYE)),
    fov: 60,
  };
}

/** Head-on view of one work with its label, from a distance chosen to fill the screen. */
export function facePose(
  layout: RoomLayout,
  index: number,
  size: { width: number; height: number },
  aspect: number,
  baseFov: number,
  freeHeight = 0.8,
): Pose {
  const a = slotAngle(layout, index + 1);
  const total = size.width + LABEL_GAP + LABEL_WIDTH;
  const shift = (LABEL_GAP + LABEL_WIDTH) / 2;
  const ang = a + shift / layout.radius;
  const tanOf = (fov: number) => Math.tan((fov * Math.PI) / 360);
  let fov = baseFov;
  const dWidth = (f: number) => total / (0.86 * 2 * tanOf(f) * aspect);
  const dHeight = (f: number) => size.height / (0.62 * 2 * tanOf(f) * freeHeight);
  let d = Math.max(dWidth(fov), dHeight(fov));
  if (d > 4.6) {
    const need = 2 * Math.atan(total / (0.86 * 2 * 4.6 * aspect)) * (180 / Math.PI);
    fov = clamp(Math.max(fov, need), baseFov, 100);
    d = Math.max(dWidth(fov), dHeight(fov));
  }
  d = clamp(d, 2.4, 4.6);
  return {
    pos: v(point(ang, layout.radius - d, HANG)),
    look: v(point(ang, layout.radius, HANG)),
    fov,
  };
}

/** Blend between walking pose and face pose by amount 0..1. */
export function blendPose(a: Pose, b: Pose, t: number): Pose {
  return {
    pos: lerp3(a.pos, b.pos, t),
    look: lerp3(a.look, b.look, t),
    fov: a.fov + (b.fov - a.fov) * t,
  };
}

/** Camera in front of an open work along its normal. */
export function openPose(
  layout: RoomLayout,
  index: number,
  size: { width: number; height: number },
  inset: number,
  aspect: number,
  fov: number,
  freeHeight = 0.8,
): Pose {
  const a = slotAngle(layout, index + 1);
  const t = Math.tan((fov * Math.PI) / 360);
  const dH = size.height / (0.8 * 2 * t * freeHeight);
  const dW = size.width / (0.84 * 2 * t * aspect);
  const d = clamp(Math.max(dH, dW), 1.6, 9);
  const surface = layout.radius - inset;
  return {
    pos: v(point(a, surface - d, HANG - 0.05)),
    look: v(point(a, surface, HANG - 0.05)),
    fov,
  };
}

export const introStart = (portrait: boolean) => (portrait ? START_PORTRAIT : START);

/** Intro camera start pose (far side of the room, looking up across it). */
export function introStartPose(layout: RoomLayout, portrait: boolean): Pose {
  const angle = introStart(portrait) + Math.PI + 0.42;
  return {
    pos: v(point(angle, layout.radius * 0.78, 1.5)),
    look: v(point(angle + Math.PI, layout.radius, 4.4)),
    fov: portrait ? 88 : 54,
  };
}

export const easeInOutCubic = (u: number) =>
  u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

/** Quadratic Bezier from the intro start to the walking pose; control at 0.48R, height 1.55. */
export function introPosition(layout: RoomLayout, from: V3, to: V3, u: number): V3 {
  const e = easeInOutCubic(clamp(u, 0, 1));
  const mx = (from[0] + to[0]) / 2;
  const mz = (from[2] + to[2]) / 2;
  const len = Math.hypot(mx, mz) || 1;
  const c: V3 = [(mx / len) * 0.48 * layout.radius, 1.55, (mz / len) * 0.48 * layout.radius];
  const s = 1 - e;
  return [
    s * s * from[0] + 2 * s * e * c[0] + e * e * to[0],
    s * s * from[1] + 2 * s * e * c[1] + e * e * to[1],
    s * s * from[2] + 2 * s * e * c[2] + e * e * to[2],
  ];
}

export function introRotationT(u: number) {
  return easeInOutCubic(clamp((u - 0.12) / 0.88, 0, 1));
}

export function introFov(from: number, to: number, u: number) {
  return from + (to - from) * easeInOutCubic(clamp(u, 0, 1));
}
