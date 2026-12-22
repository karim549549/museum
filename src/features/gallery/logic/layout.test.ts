import { describe, expect, it } from 'vitest';
import {
  EYE,
  H,
  HANG,
  TITLE_WIDTH,
  paintingPlacement,
  paintingSize,
  point,
  roomLayout,
  slotAngle,
  slotExtent,
  wallMount,
  MIN_RADIUS,
  hangWork,
  SPACING,
  SPOT_OFFSET,
  doorAngle,
  DOOR_WIDTH,
} from './layout';

describe('roomLayout', () => {
  it.each([4, 8, 40])('computes constants for %i works', (n) => {
    const l = roomLayout(n);
    expect(l.units).toBe(l.count + 2.5);
    expect(l.works).toBe(n);
    expect(l.radius).toBeCloseTo(Math.max(MIN_RADIUS, (l.units * SPACING) / (2 * Math.PI)));
    expect(l.unit).toBeCloseTo((2 * Math.PI) / l.units);
    expect(l.walkRadius).toBeCloseTo(0.77 * l.radius);
    expect(l.skyRadius).toBeCloseTo(0.28 * l.radius);
  });

  it('uses the minimum radius for small rooms and grows for big ones', () => {
    expect(roomLayout(4).radius).toBeCloseTo(MIN_RADIUS, 1);
    expect(roomLayout(40).radius).toBeGreaterThan(MIN_RADIUS);
  });

  it('fills the whole wall: works repeat in order, about the reference spacing apart', () => {
    for (const n of [4, 5, 6, 7, 13, 24, 40]) {
      const l = roomLayout(n);
      expect(l.count).toBeGreaterThanOrEqual(Math.min(n, 1) * 20);
      expect(l.count % n).toBe(0);
      expect(l.loops).toBe(true);
      const gap = l.unit * l.radius;
      expect(gap).toBeGreaterThanOrEqual(SPACING - 1e-9);
      expect(gap).toBeLessThan(SPACING * 1.2);
    }
    expect(roomLayout(6).count).toBe(24);
    expect(roomLayout(40).count).toBe(40);
    expect(hangWork(roomLayout(6), 7)).toBe(1);
    expect(hangWork(roomLayout(6), 23)).toBe(5);
  });
  it('places ceiling spots by the 30 degree rule', () => {
    expect(SPOT_OFFSET).toBeCloseTo((H - 0.35 - HANG) * Math.tan(Math.PI / 6));
    expect(SPOT_OFFSET).toBeGreaterThan(1.9);
  });
});

describe('slotAngle', () => {
  it('puts the title in slot 0 and work i in slot i+1', () => {
    const l = roomLayout(8);
    expect(slotAngle(l, 0)).toBe(0);
    expect(slotAngle(l, 1)).toBeCloseTo(l.unit);
    expect(slotAngle(l, 8)).toBeCloseTo(8 * l.unit);
  });
});

describe('point', () => {
  it('converts angle, radius and height to x, y, z', () => {
    const p = point(Math.PI / 2, 10, 3);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBe(3);
    expect(p.z).toBeCloseTo(10);
  });
});

describe('paintingSize', () => {
  it('uses 1.9 high for portrait', () => {
    const s = paintingSize(1200, 1600);
    expect(s.height).toBe(1.9);
    expect(s.width).toBeCloseTo(1.9 * 0.75);
  });

  it('caps landscape height at 1.72 and width stays within bounds', () => {
    const s = paintingSize(1600, 1200);
    expect(s.height).toBeCloseTo(Math.min(1.72, 2.15 / (4 / 3)));
    expect(s.width).toBeCloseTo(s.height * (4 / 3));
  });

  it('shrinks very wide covers so width is capped at 2.15', () => {
    const s = paintingSize(3000, 1000);
    expect(s.width).toBeCloseTo(2.15);
  });

  it('treats a square as landscape (aspect 1 is not < 1)', () => {
    expect(paintingSize(1400, 1400).height).toBeCloseTo(1.72);
  });
});

describe('constants', () => {
  it('matches ARCHITECTURE', () => {
    expect(H).toBe(5.6);
    expect(EYE).toBe(1.6);
    expect(HANG).toBe(1.68);
  });
});

describe('room fit (4, 8 and 40 works)', () => {
  it.each([4, 8, 40])('nothing overlaps or sinks into the wall with %i works', (n) => {
    const l = roomLayout(n);
    const chord = (slots: number) => 2 * l.radius * Math.sin((slots * l.unit) / 2);
    const widest = paintingSize(3000, 1000).width;
    const ext = slotExtent(widest);

    // work -> next work
    expect(ext.right + ext.left).toBeLessThanOrEqual(chord(1));
    // title -> first work, last work -> title
    expect(TITLE_WIDTH / 2 + ext.left).toBeLessThanOrEqual(chord(1));
    expect(ext.right + TITLE_WIDTH / 2).toBeLessThanOrEqual(chord(2.5));

    const p = paintingPlacement(l, 0, widest);
    const sag = l.radius - Math.sqrt(l.radius ** 2 - (widest / 2) ** 2);
    expect(p.inset).toBeGreaterThanOrEqual(sag);
  });
});

describe('wallMount', () => {
  it('keeps both edges of a flat element inside the wall', () => {
    const l = roomLayout(8);
    const m = wallMount(l, 1, 2, 0.55);
    const r = Math.hypot(m.position.x, m.position.z);
    expect(Math.hypot(r, 0.55)).toBeLessThan(l.radius);
  });
});

describe('door', () => {
  it.each([4, 8, 40])('fits between the last work and the title (%i works)', (n) => {
    const l = roomLayout(n);
    const a = doorAngle(l);
    const chord = (da: number) => 2 * l.radius * Math.sin(Math.abs(da) / 2);
    const ext = slotExtent(paintingSize(3000, 1000).width);
    expect(chord(a - n * l.unit)).toBeGreaterThan(ext.right + DOOR_WIDTH / 2 + 0.2);
    expect(chord((n + 2.5) * l.unit - a)).toBeGreaterThan(TITLE_WIDTH / 2 + DOOR_WIDTH / 2 + 0.2);
  });
});
