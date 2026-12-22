'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useUI } from '../store';

export function Loader({ title }: { title: string }) {
  const ready = useUI((s) => s.ready);
  const [progress, setProgress] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const [done, setDone] = useState(false);
  const real = useRef(0);

  useEffect(() => {
    const started = performance.now();
    const m = THREE.DefaultLoadingManager;
    const prev = m.onProgress;
    m.onProgress = (url, loaded, total) => {
      real.current = total ? loaded / total : 0;
      prev?.(url, loaded, total);
    };
    const tick = setInterval(() => {
      const t = (performance.now() - started) / 1000;
      const creep = Math.min(0.4, (t / 15) * 0.4);
      setProgress((p) => Math.max(p, creep, real.current));
    }, 120);
    const timeout = setTimeout(() => setTimedOut(true), 9000);
    return () => {
      m.onProgress = prev;
      clearInterval(tick);
      clearTimeout(timeout);
    };
  }, []);

  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setSettled(true), 350);
    return () => clearTimeout(t);
  }, [ready]);

  const fading = settled || timedOut;
  useEffect(() => {
    if (!fading) return;
    const t = setTimeout(() => setDone(true), 1150);
    return () => clearTimeout(t);
  }, [fading]);

  if (done) return null;
  const shown = ready ? 1 : progress;
  const C = 2 * Math.PI * 44;
  return (
    <div className={`loader ${fading ? 'loader--out' : ''}`} role="status" aria-live="polite">
      <svg viewBox="-56 -56 112 112" width="124" height="124">
        <circle r="44" fill="none" stroke="rgba(40,40,38,.15)" strokeWidth="2" />
        <circle
          r="44"
          fill="none"
          stroke="#2b2b29"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - shown)}
          transform="rotate(-90)"
          style={{ transition: 'stroke-dashoffset .5s ease' }}
        />
        <circle r="24" fill="none" stroke="rgba(40,40,38,.35)" strokeWidth="1" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle
            key={i}
            cx={Math.cos((i / 6) * 6.283) * 24}
            cy={Math.sin((i / 6) * 6.283) * 24}
            r="2"
            fill="#2b2b29"
          />
        ))}
      </svg>
      <p className="loader__name">{title}</p>
      <p className="loader__sub">Opening the gallery</p>
    </div>
  );
}
