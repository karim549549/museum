import { useSyncExternalStore } from 'react';
import { nearestTurn } from './logic/motion';
import { slotAngle, type RoomLayout } from './logic/layout';

/** Per-frame values. Plain mutable object: never trigger React renders. */
export const motion = {
  pos: 0,
  target: 0,
  look: 0,
  lookTarget: 0,
  mx: 0,
  my: 0,
  mouse: false,
  touch: false,
  dragging: false,
  introSpeed: 1,
  leaveStart: -1,
  spot: 0,
  spotEl: null as HTMLElement | null,
  mapDot: null as SVGElement | null,
  userInput: false,
  loadProgress: 0,
  exitStart: -1,
};

export interface WorldWork {
  index: number;
  width: number;
  height: number;
  inset: number;
}
export const world = { layout: null as RoomLayout | null, works: [] as WorldWork[] };

export function publishWorld(layout: RoomLayout, works: WorldWork[]) {
  world.layout = layout;
  world.works = works;
}

export interface UIState {
  mode: 'pending' | 'room' | 'grid';
  openIndex: number;
  ready: boolean;
  introActive: boolean;
  introDone: boolean;
  interacted: boolean;
  leaving: boolean;
  baked: boolean;
  bakedBench: boolean;
  veil: 'none' | 'in' | 'out';
}

let ui: UIState = {
  mode: 'pending',
  openIndex: -1,
  ready: false,
  introActive: false,
  introDone: true,
  interacted: false,
  leaving: false,
  baked: false,
  bakedBench: false,
  veil: 'none',
};
const listeners = new Set<() => void>();

export const getUI = () => ui;
export function setUI(patch: Partial<UIState>) {
  ui = { ...ui, ...patch };
  listeners.forEach((l) => l());
}
export function useUI<T>(selector: (s: UIState) => T): T {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => selector(ui),
    () => selector(ui),
  );
}

const openAngle = (i: number) => slotAngle(world.layout!, i + 1) - 0.25;

export function openWork(i: number, push = true) {
  if (!world.layout || i < 0 || i >= world.works.length) return;
  const was = ui.openIndex >= 0;
  const t = nearestTurn(openAngle(i), motion.pos);
  motion.pos = motion.target = t;
  setUI({ openIndex: i, interacted: true });
  if (push) {
    if (was) history.replaceState({ museumOpen: i }, '');
    else history.pushState({ museumOpen: i }, '');
  }
}

function finishClose() {
  if (ui.openIndex < 0 || !world.layout) return;
  const t = nearestTurn(openAngle(ui.openIndex), motion.pos);
  motion.pos = motion.target = t;
  setUI({ openIndex: -1 });
}

/** Close the open work. Goes through history so browser Back and our own close agree. */
export function closeWork() {
  if (ui.openIndex < 0) return;
  if (history.state && history.state.museumOpen !== undefined) history.back();
  else finishClose();
}

/** Walk out through the door: camera walks up, door opens, white veil, then the grid wall. */
export function startExit() {
  if (motion.exitStart >= 0 || !world.layout) return;
  if (ui.openIndex >= 0) setUI({ openIndex: -1 });
  const door = nearestTurn((world.layout.count + 1.25) * world.layout.unit, motion.pos);
  motion.pos = motion.target = door;
  motion.exitStart = performance.now() / 1000;
  setUI({ interacted: true, veil: 'in' });
  setTimeout(() => {
    motion.exitStart = -1;
    setUI({ mode: 'grid', veil: 'out', openIndex: -1 });
    setTimeout(() => setUI({ veil: 'none' }), 700);
  }, 1700);
}

export function stepWork(dir: 1 | -1) {
  const n = world.works.length;
  if (ui.openIndex < 0 || n === 0) return;
  openWork((ui.openIndex + dir + n) % n);
}

export function onPopState(e: PopStateEvent) {
  const open = e.state && e.state.museumOpen;
  if (open === undefined || open === null) finishClose();
  else if (ui.openIndex < 0) openWork(open, false);
}

if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  Object.assign(window, { __museum: { motion, world, getUI } });
}
