'use client';

import { useEffect, useRef } from 'react';
import { hangWork, slotAngle, roomLayout } from '../logic/layout';
import { motion, openWork, useUI } from '../store';

export function MiniMap({ count }: { count: number }) {
  const introDone = useUI((s) => s.introDone);
  const open = useUI((s) => s.openIndex);
  const dot = useRef<SVGGElement>(null);
  useEffect(() => {
    motion.mapDot = dot.current;
    return () => {
      motion.mapDot = null;
    };
  }, [introDone]);
  if (!introDone) return null;
  const l = roomLayout(count);
  return (
    <div className="minimap" role="group" aria-label="Map of the room">
      <svg viewBox="-52 -52 104 104" width="100%" height="100%">
        <circle r="48" className="minimap__ring" />
        {Array.from({ length: l.count }, (_, i) => {
          const a = slotAngle(l, i + 1);
          return (
            <circle
              key={i}
              cx={Math.cos(a) * 38}
              cy={Math.sin(a) * 38}
              r={open === i ? 5 : 3.4}
              className={`minimap__work ${open === i ? 'is-open' : ''}`}
              onClick={() => openWork(i)}
            >
              <title>{`Catalog ${hangWork(l, i) + 1}`}</title>
            </circle>
          );
        })}
        <g ref={dot}>
          <path d="M 22 0 L 14 -5 L 14 5 Z" className="minimap__me" />
        </g>
      </svg>
    </div>
  );
}
