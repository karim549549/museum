'use client';

import { useEffect, useRef } from 'react';
import { motion } from '../store';

/** Dark overlay with a soft oval hole on the open work. Updated from the render loop. */
export function Spotlight() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    motion.spotEl = ref.current;
    return () => {
      motion.spotEl = null;
    };
  }, []);
  return <div ref={ref} className="spotlight" aria-hidden style={{ display: 'none' }} />;
}
