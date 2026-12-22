import type * as THREE from 'three';
import { damp, nearestWork } from '../logic/motion';
import { getUI, motion, world } from '../store';

/** Labels fade when a work is open, and other labels fade when turned towards one work (|look| > 0.45). */
export function fadeLabel(mat: THREE.MeshBasicMaterial | null, index: number, dt: number) {
  if (!mat || !world.layout) return;
  const open = getUI().openIndex >= 0;
  let want = open ? 0 : 1;
  if (!open && Math.abs(motion.look) > 0.45) {
    const faced = nearestWork(motion.pos + 0.06, world.layout.unit, world.layout.count);
    if (faced !== index) want = 0;
  }
  mat.opacity = damp(mat.opacity, want, 6, dt);
}

/** True when the camera is within half a slot of work `index` (time to load the sharp cover). */
export function isNear(index: number) {
  if (!world.layout) return false;
  const a = (index + 1) * world.layout.unit;
  const d = Math.abs(
    ((((motion.pos + 0.42 - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI,
  );
  return d < world.layout.unit * 0.5 + 0.42 || getUI().openIndex === index;
}
