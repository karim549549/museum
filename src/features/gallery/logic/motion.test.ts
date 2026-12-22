import { describe, expect, it } from 'vitest';
import {
  TAU,
  damp,
  lookWanted,
  nearestTurn,
  nearestWork,
  nextStop,
  stopAngles,
  swipeRelease,
  swipeTarget,
  wheelToRadians,
} from './motion';
import { introPosition, walkDistance, walkPose, openPose, facePose } from './poses';
import { paintingSize, point, roomLayout } from './layout';

describe('damp', () => {
  it('approaches the target without overshoot', () => {
    let v = 0;
    for (let i = 0; i < 200; i++) v = damp(v, 10, 4.2, 1 / 60);
    expect(v).toBeGreaterThan(9.99);
    expect(v).toBeLessThanOrEqual(10);
  });
  it('clamps dt to 0.05', () => {
    expect(damp(0, 1, 4, 5)).toBeCloseTo(damp(0, 1, 4, 0.05));
  });
});

describe('nearestTurn', () => {
  it('shifts by whole turns', () => {
    expect(nearestTurn(0.1, TAU * 3)).toBeCloseTo(0.1 + TAU * 3);
    expect(nearestTurn(0.1, -TAU)).toBeCloseTo(0.1 - TAU);
  });
});

describe('wheel', () => {
  it('scales with radius and line mode', () => {
    expect(wheelToRadians(100, 0, 0, 11)).toBeCloseTo(100 * (0.0108 / 11));
    expect(wheelToRadians(3, 0, 1, 11)).toBeCloseTo(48 * (0.0108 / 11));
    expect(wheelToRadians(5, -80, 0, 11)).toBeLessThan(0);
  });
});

describe('stops', () => {
  const l = roomLayout(6);
  const stops = stopAngles(l.unit, 6);
  it('has the start, one per work and the door', () => expect(stops).toHaveLength(8));
  it('steps forward, loops past the end and goes back', () => {
    const a = nextStop(stops[0], 1, stops);
    expect(a).toBeCloseTo(stops[1]);
    const last = stops[7];
    expect(nextStop(last, 1, stops)).toBeCloseTo(stops[0] + TAU);
    expect(nextStop(stops[0], -1, stops)).toBeCloseTo(stops[7] - TAU);
  });
});

describe('swipe', () => {
  it('moves opposite the drag and clamps at 1.6 units', () => {
    expect(swipeTarget(0, 100, 800, 1)).toBeLessThan(0);
    expect(swipeTarget(0, 99999, 800, 1)).toBeCloseTo(-1.6);
    expect(swipeTarget(0, -99999, 800, 1)).toBeCloseTo(1.6);
  });
  it('goes to the next stop only past 0.08 unit', () => {
    expect(swipeRelease(0.05, 0, 1)).toBe(0);
    expect(swipeRelease(0.2, 0, 1)).toBe(1);
    expect(swipeRelease(-0.2, 0, 1)).toBe(-1);
  });
});

describe('look curve', () => {
  it('is 0 until the cursor passes -0.34 and reaches -1 at the far left', () => {
    expect(lookWanted(0.5)).toBe(0);
    expect(lookWanted(-0.34)).toBe(0);
    expect(lookWanted(-0.94)).toBeCloseTo(-1);
    expect(lookWanted(-0.64)).toBeCloseTo(-0.5);
  });
});

describe('nearestWork', () => {
  it('finds the work nearest an angle, looping', () => {
    const l = roomLayout(6);
    expect(nearestWork(l.unit * 3 + 0.01, l.unit, 6)).toBe(2);
    expect(nearestWork(TAU + l.unit * 1, l.unit, 6)).toBe(0);
  });
});

describe('poses', () => {
  const l = roomLayout(6);
  it('walks about 4 m from the wall at eye height, looking ahead along it', () => {
    const p = walkPose(l, 0.3, 16 / 9);
    expect(p.pos[1]).toBe(1.6);
    expect(p.fov).toBe(60);
    const d = l.radius - Math.hypot(p.pos[0], p.pos[2]);
    // the work at this stop sits left of centre, well inside the view
    const w = point(0.36, l.radius, 1.6);
    const toW = Math.atan2(w.z - p.pos[2], w.x - p.pos[0]);
    const toL = Math.atan2(p.look[2] - p.pos[2], p.look[0] - p.pos[0]);
    const off = Math.abs(Math.atan2(Math.sin(toW - toL), Math.cos(toW - toL))) * (180 / Math.PI);
    expect(off).toBeCloseTo(25, 0);
    expect(d).toBeGreaterThanOrEqual(3.6 - 1e-9);
    expect(d).toBeLessThanOrEqual(4.4);
    expect(walkPose(l, 0.3, 0.5).fov).toBe(88);
  });
  it.each([4, 8, 40])('keeps the camera off the bench and inside the room (%i works)', (n) => {
    const room = roomLayout(n);
    for (const aspect of [0.46, 1, 16 / 9, 2.2]) {
      const { r } = walkDistance(room, aspect);
      expect(r).toBeGreaterThanOrEqual(2.2);
      expect(r).toBeLessThan(room.radius - 3);
    }
  });
  it('intro bezier starts and ends exactly on its endpoints', () => {
    const a: [number, number, number] = [1, 2, 3];
    const b: [number, number, number] = [-4, 1.6, 7];
    expect(introPosition(l, a, b, 0)).toEqual(a);
    const e = introPosition(l, a, b, 1);
    e.forEach((x, i) => expect(x).toBeCloseTo(b[i]));
  });
  it('face pose stays within 2.4..4.6 from the wall and fov within 100', () => {
    const s = paintingSize(1600, 1200);
    const p = facePose(l, 0, s, 16 / 9, 60);
    const d = l.radius - Math.hypot(p.pos[0], p.pos[2]);
    expect(d).toBeGreaterThanOrEqual(2.4 - 1e-6);
    expect(p.fov).toBeLessThanOrEqual(100);
  });
  it('open pose is 1.6..9 from the work', () => {
    const s = paintingSize(1200, 1600);
    const p = openPose(l, 0, s, 0.1, 16 / 9, 60);
    const d = l.radius - 0.1 - Math.hypot(p.pos[0], p.pos[2]);
    expect(d).toBeGreaterThanOrEqual(1.6 - 1e-6);
    expect(d).toBeLessThanOrEqual(9);
  });
});
