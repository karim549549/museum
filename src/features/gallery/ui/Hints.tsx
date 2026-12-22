'use client';

import { useUI } from '../store';

export function Hints() {
  const interacted = useUI((s) => s.interacted);
  const introDone = useUI((s) => s.introDone);
  const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
  if (!introDone) return null;
  return (
    <div className={`hints ${interacted ? 'hints--gone' : ''}`} aria-hidden={interacted}>
      <span>{touch ? 'Swipe to walk the room' : 'Scroll to walk the room'}</span>
      <span className="hints__dot" />
      <span>{touch ? 'Pinch to step closer or back' : '↑ ↓ or pinch to step closer or back'}</span>
      <span className="hints__dot" />
      <span>{touch ? 'Tap a painting' : 'Click a painting'}</span>
    </div>
  );
}
