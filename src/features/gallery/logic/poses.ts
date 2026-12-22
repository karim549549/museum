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

/** Walking pose, measured in the reference gallery: 4.1 m off the wall at eye height, 60° lens. */
export const WALK_OFF_WALL = 4.1;
/** The camera stands this far back along the wall from the work at the stop. */
export const WALK_BEHIND = 5.7;
/** The camera looks this far in from straight along the wall, towards the wall. */
export const WALK_YAW = 19;

export function walkDistance(layout: RoomLayout, aspect: number) {
  const portrait = aspect < 1;
  const r = Math.max(2.2, layout.radius - WALK_OFF_WALL - (portrait ? 0.5 : 0));
  return { r, fov: portrait ? 80 : 60 };
}

/**
 * The visitor walks along the wall and looks ahead along the curve: the work at the stop is large on
 * the left and the next works recede to the right (about five in view on a wide screen).
 */
/** The centre view sits this far past the room centre (fraction of R), looking back across the room. */
export const CENTRE_BACK = 0.6;

/**
 * The wide view: stepped back across the room, past the centre, looking at the wall the visitor was
 * walking along, so most of the museum is in view. Scrolling turns it round the room.
 */
export function centrePose(layout: RoomLayout, pos: number, aspect: number): Pose {
  const portrait = aspect < 1;
  const heading = pos + 0.06 + 3 / layout.radius;
  return {
    pos: v(point(heading + Math.PI, CENTRE_BACK * layout.radius, EYE + 0.1)),
    look: v(point(heading, layout.radius, HANG + 0.35)),
    fov: portrait ? 92 : 76,
  };
}

/** Where the visitor stands: the wall view (0), the centre view (1), or on the way between. */
export function standPose(layout: RoomLayout, pos: number, aspect: number, back: number): Pose {
  const walk = walkPose(layout, pos, aspect);
  if (back <= 0.0005) return walk;
  return blendPose(walk, centrePose(layout, pos, aspect), easeInOutCubic(clamp(back, 0, 1)));
}

export function walkPose(layout: RoomLayout, pos: number, aspect: number): Pose {
  const portrait = aspect < 1;
  const { r, fov } = walkDistance(layout, aspect);
  const camA = pos + 0.06 - (portrait ? 4.6 : WALK_BEHIND) / layout.radius;
  const cam = point(camA, r, EYE);
  const yaw = ((portrait ? 31 : WALK_YAW) * Math.PI) / 180;
  // tangent (walking direction) turned `yaw` towards the wall
  const dx = -Math.sin(camA) * Math.cos(yaw) + Math.cos(camA) * Math.sin(yaw);
  const dz = Math.cos(camA) * Math.cos(yaw) + Math.sin(camA) * Math.sin(yaw);
  return { pos: v(cam), look: [cam.x + dx * 10, EYE + 0.08, cam.z + dz * 10], fov };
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
