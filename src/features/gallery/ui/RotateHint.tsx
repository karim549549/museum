'use client';

import { useEffect, useState } from 'react';
import { useUI } from '../store';

export function RotateHint() {
  const ready = useUI((s) => s.ready);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const portrait = window.matchMedia('(orientation: portrait)');
    const touch = window.matchMedia('(pointer: coarse)').matches;
    if (!touch || !portrait.matches) return;
    const showT = setTimeout(() => setShow(true), 0);
    const hide = () => setShow(false);
    const t = setTimeout(hide, 3000);
    portrait.addEventListener('change', hide);
    window.addEventListener('pointerdown', hide, { once: true });
    return () => {
      clearTimeout(showT);
      clearTimeout(t);
      portrait.removeEventListener('change', hide);
      window.removeEventListener('pointerdown', hide);
    };
  }, [ready]);
  if (!show) return null;
  return (
    <div className="rotate-hint" aria-hidden>
      <svg viewBox="0 0 40 40" width="56" height="56" className="rotate-hint__icon">
        <rect
          x="12"
          y="4"
          width="16"
          height="32"
          rx="3"
          fill="none"
          stroke="#fff"
          strokeWidth="2"
        />
        <circle cx="20" cy="31" r="1.4" fill="#fff" />
      </svg>
      <span>Rotate for a wider view</span>
    </div>
  );
}
