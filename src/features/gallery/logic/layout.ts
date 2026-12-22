export const H = 5.6;
export const EYE = 1.6;
export const HANG = 1.68;

export interface RoomLayout {
  count: number;
  units: number;
  unit: number;
  radius: number;
  walkRadius: number;
  skyRadius: number;
  /** True when the works go all the way round, so walking loops. Otherwise the walk runs from the title to the door. */
  loops: boolean;
}

/** Distance between neighbouring works on the wall, in metres (measured in the reference gallery). */
export const SPACING = 4.27;
/** Smallest room radius in metres (the reference gallery is 18 m). Few works hang together on part of the wall. */
export const MIN_RADIUS = 18;
/** Ceiling spots follow the museum 30° rule: this far out from the wall, aimed at the work centre. */
export const SPOT_DROP = 0.35;
export const SPOT_OFFSET = (H - SPOT_DROP - HANG) * Math.tan(Math.PI / 6);

export function roomLayout(count: number): RoomLayout {
  const units = count + 2.5;
  const radius = Math.max(MIN_RADIUS, (units * SPACING) / (2 * Math.PI));
  const loops = units * SPACING >= 2 * Math.PI * MIN_RADIUS;
  const unit = loops ? (2 * Math.PI) / units : SPACING / radius;
  return {
    count,
    units,
    unit,
    radius,
    loops,
    walkRadius: 0.77 * radius,
    skyRadius: 0.28 * radius,
  };
}

/** Title is slot 0, work i is slot i + 1. */
export function slotAngle(layout: RoomLayout, slot: number): number {
  return slot * layout.unit;
}

export function point(angle: number, radius: number, y: number) {
  return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
}

export function paintingSize(w: number, h: number) {
  const aspect = w / h;
  const height = aspect < 1 ? 1.9 : Math.min(1.72, 2.15 / aspect);
  return { width: height * aspect, height };
}

/**
 * Placement of work i on the wall: faces the centre, pulled in so the
 * painting's corners do not sink into the curved wall.
 */
export function paintingPlacement(layout: RoomLayout, index: number, width: number) {
  const angle = slotAngle(layout, index + 1);
  const half = width / 2;
  const sag = layout.radius - Math.sqrt(layout.radius * layout.radius - half * half);
  const r = layout.radius - sag - 0.06;
  return {
    angle,
    rotationY: -Math.PI / 2 - angle,
    position: point(angle, r, HANG),
    inset: layout.radius - r,
  };
}

export const LABEL_WIDTH = 1.1;
export const LABEL_GAP = 0.2;
export const TITLE_WIDTH = 3.2;

/** How far a slot's content reaches to the left and right of the slot centre (wall units). */
export function slotExtent(paintingWidth: number) {
  return { left: paintingWidth / 2, right: paintingWidth / 2 + LABEL_GAP + LABEL_WIDTH };
}

/** How far a flat element of the given half-width must sit in front of the curved wall so its edges stay visible. */
export function wallSag(radius: number, halfWidth: number) {
  return radius - Math.sqrt(Math.max(0, radius * radius - halfWidth * halfWidth));
}

/** Transform for a flat element on the wall at `angle`, shifted `offsetX` wall units to the viewer's right. */
export function wallMount(
  layout: RoomLayout,
  angle: number,
  offsetX: number,
  halfWidth: number,
  gap = 0.02,
) {
  const a = angle + offsetX / layout.radius;
  const r = layout.radius - wallSag(layout.radius, halfWidth) - gap;
  return { position: point(a, r, 0), rotationY: -Math.PI / 2 - a };
}

export const DOOR_WIDTH = 1.5;
export const DOOR_HEIGHT = 2.9;

/** The exit door sits in the gap between the last work and the title. */
export function doorAngle(layout: RoomLayout) {
  return (layout.count + 1.25) * layout.unit;
}
