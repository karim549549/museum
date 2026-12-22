import {
  clamp,
  clampWalk,
  nextStop,
  nearestStop,
  nearestTurn,
  nearestWork,
  stopAngles,
  swipeRelease,
  swipeTarget,
  wheelToRadians,
} from './logic/motion';
import {
  closeWork,
  getUI,
  motion,
  onPopState,
  openWork,
  setUI,
  startExit,
  stepWork,
  world,
} from './store';

function facingDoor() {
  const l = world.layout!;
  const door = nearestTurn((l.count + 1.25) * l.unit, motion.target + 0.06);
  return Math.abs(door - motion.target - 0.06) < l.unit * 0.5;
}

const TOP = 76;
const BOTTOM = 84;

function stops() {
  const l = world.layout!;
  return stopAngles(l.unit, l.count, window.innerWidth < window.innerHeight);
}

function go(dir: 1 | -1) {
  if (!world.layout) return;
  motion.target = nextStop(motion.target, dir, stops(), world.layout.loops);
}

function touched() {
  if (!getUI().interacted) setUI({ interacted: true });
  if (getUI().introActive) motion.introSpeed = 6;
}

/** Attach all room input. Returns a function that removes it again. */
export function attachInput(el: HTMLElement): () => void {
  const off: Array<() => void> = [];
  const on = (
    target: Window | HTMLElement,
    type: string,
    fn: (e: never) => void,
    opts?: AddEventListenerOptions,
  ) => {
    target.addEventListener(type, fn as EventListener, opts);
    off.push(() => target.removeEventListener(type, fn as EventListener, opts));
  };

  on(
    window,
    'wheel',
    ((e: WheelEvent) => {
      if ((e.target as HTMLElement).closest('[data-scroll]')) return;
      e.preventDefault();
      touched();
      if (getUI().introActive || !world.layout) return;
      if (getUI().openIndex >= 0) return closeWork();
      motion.target += wheelToRadians(e.deltaY, e.deltaX, e.deltaMode, world.layout.radius);
      if (!world.layout.loops) motion.target = clampWalk(motion.target, stops());
      motion.userInput = true;
    }) as never,
    { passive: false },
  );

  on(window, 'keydown', ((e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target as HTMLElement).tagName;
    const interactive = tag === 'BUTTON' || tag === 'A' || tag === 'INPUT';
    const ui = getUI();
    touched();
    if (ui.introActive || !world.layout) return;
    const open = ui.openIndex >= 0;
    switch (e.key) {
      case 'Escape':
        if (open) closeWork();
        break;
      case 'ArrowRight':
      case 'ArrowDown':
      case 'PageDown':
        e.preventDefault();
        if (open) stepWork(1);
        else go(1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
      case 'PageUp':
        e.preventDefault();
        if (open) stepWork(-1);
        else go(-1);
        break;
      case ' ':
        if (interactive) return;
        e.preventDefault();
        if (open) stepWork(e.shiftKey ? -1 : 1);
        else go(e.shiftKey ? -1 : 1);
        break;
      case 'Enter':
        if (interactive || open) return;
        if (facingDoor()) startExit();
        else openWork(nearestWork(motion.target + 0.06, world.layout.unit, world.layout.count));
        break;
    }
  }) as never);

  // pointer: mouse look, touch swipe
  let swipe: {
    id: number;
    x: number;
    y: number;
    start: number;
    axis: 'x' | 'y' | null;
    t: number;
  } | null = null;

  on(window, 'pointermove', ((e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      motion.mouse = true;
      if (e.clientY < TOP || e.clientY > window.innerHeight - BOTTOM) return;
      motion.mx = clamp((e.clientX / window.innerWidth) * 2 - 1, -1, 1);
      motion.my = clamp(((e.clientY - TOP) / (window.innerHeight - TOP - BOTTOM)) * 2 - 1, -1, 1);
    }
  }) as never);

  on(el, 'pointerdown', ((e: PointerEvent) => {
    if (e.pointerType !== 'touch') return;
    motion.touch = true;
    touched();
    if (getUI().introActive) return;
    swipe = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      start: motion.target,
      axis: null,
      t: performance.now(),
    };
    motion.dragging = true;
  }) as never);

  on(window, 'pointermove', ((e: PointerEvent) => {
    if (!swipe || e.pointerId !== swipe.id || !world.layout) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    if (!swipe.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      swipe.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    }
    if (getUI().openIndex >= 0) return;
    const drag = swipe.axis === 'x' ? dx : dy;
    const len = swipe.axis === 'x' ? window.innerWidth : window.innerHeight;
    motion.target = swipeTarget(swipe.start, drag, len, world.layout.unit);
    if (!world.layout.loops) motion.target = clampWalk(motion.target, stops());
    motion.userInput = true;
  }) as never);

  const end = ((e: PointerEvent) => {
    if (!swipe || e.pointerId !== swipe.id) return;
    const s = swipe;
    swipe = null;
    motion.dragging = false;
    if (!world.layout) return;
    if (getUI().openIndex >= 0) {
      if (s.axis === 'y' && e.clientY - s.y > 60) closeWork();
      return;
    }
    if (!s.axis) return;
    const dir = swipeRelease(motion.target, s.start, world.layout.unit);
    const loops = world.layout.loops;
    if (dir === 0) motion.target = nearestStop(s.start, stops(), loops);
    else motion.target = nextStop(s.start, dir, stops(), loops);
  }) as never;
  on(window, 'pointerup', end);
  on(window, 'pointercancel', end);

  on(window, 'popstate', onPopState as never);

  return () => off.forEach((f) => f());
}
