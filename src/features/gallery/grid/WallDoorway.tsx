'use client';

import { useEffect, useRef } from 'react';
import { returnToRoom } from '../store';

const WHEEL_NEEDED = 260;
const PULL_NEEDED = 130;

/**
 * The open doorway at the top of the grid wall, back into the room. Keep scrolling up at the top of
 * the page (or pull down on a phone) and the doorway grows until you step through it.
 */
export function WallDoorway() {
  const el = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let pull = 0;
    let idle = 0;
    let touchY = -1;
    const show = (p: number) => el.current?.style.setProperty('--pull', String(Math.min(1, p)));
    const release = () => {
      pull = 0;
      show(0);
    };
    const onWheel = (e: WheelEvent) => {
      if (window.scrollY > 0 || e.deltaY >= 0) return release();
      pull += -e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      show(pull / WHEEL_NEEDED);
      clearTimeout(idle);
      idle = window.setTimeout(release, 450);
      if (pull >= WHEEL_NEEDED) returnToRoom();
    };
    const onStart = (e: TouchEvent) => {
      touchY = window.scrollY <= 0 ? e.touches[0].clientY : -1;
    };
    const onMove = (e: TouchEvent) => {
      if (touchY < 0) return;
      pull = Math.max(0, e.touches[0].clientY - touchY);
      show(pull / PULL_NEEDED);
    };
    const onEnd = () => {
      if (touchY >= 0 && pull >= PULL_NEEDED) returnToRoom();
      touchY = -1;
      release();
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
    return () => {
      clearTimeout(idle);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, []);

  return (
    <button
      ref={el}
      className="wall-doorway"
      onClick={returnToRoom}
      aria-label="Walk back into the room"
    >
      <span className="wall-doorway__door" aria-hidden />
      <span className="wall-doorway__text">Scroll up to walk back into the room</span>
    </button>
  );
}
