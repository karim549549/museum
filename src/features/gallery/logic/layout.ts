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
}

export function roomLayout(count: number): RoomLayout {
  const units = count + 2.5;
  const unit = (2 * Math.PI) / units;
  const radius = Math.max(11, (units * 4.3) / (2 * Math.PI));
  return {
    count,
    units,
    unit,
    radius,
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
