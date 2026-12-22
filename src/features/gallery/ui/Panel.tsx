'use client';

import { useEffect, useRef, useState } from 'react';
import type { Work } from '@/shared/content';
import { closeWork, stepWork, useUI } from '../store';

export function Panel({ works }: { works: Work[] }) {
  const openIndex = useUI((s) => s.openIndex);
  const open = openIndex >= 0;
  const [last, setLast] = useState(0);
  const [prevOpen, setPrevOpen] = useState(false);
  const [unmounted, setUnmounted] = useState(true);
  const [entered, setEntered] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);

  // derive state from props during render (no effects needed)
  if (open && openIndex !== last) setLast(openIndex);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setUnmounted(false);
      setEntered(false);
    }
  }

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => {
        setEntered(true);
        closeBtn.current?.focus({ preventScroll: true });
      }, 50);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setUnmounted(true);
      document.getElementById('gallery-canvas')?.focus({ preventScroll: true });
    }, 560);
    return () => clearTimeout(t);
  }, [open]);

  if (unmounted && !open) return null;
  const n = works.length;
  // the wall repeats the works, so hanging place `last` shows work last % n
  const shown = ((last % n) + n) % n;
  const work = works[shown];
  if (!work) return null;

  return (
    <aside
      className={`panel ${open && entered ? 'panel--in' : ''}`}
      role="dialog"
      aria-label={`${work.title}, catalog ${shown + 1} of ${n}`}
    >
      <div className="panel__top">
        <span className="panel__count">
          {String(shown + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
        </span>
        <button ref={closeBtn} className="icon-btn" onClick={closeWork} aria-label="Close (Esc)">
          ✕
        </button>
      </div>
      <div key={last} className="panel__body">
        <h2 className="panel__title">{work.title}</h2>
        {work.description ? <p className="panel__desc">{work.description}</p> : null}
        <a className="btn btn--primary" href={work.link} target="_blank" rel="noopener">
          View full catalog <span aria-hidden>↗</span>
        </a>
        <p className="panel__note">Opens the full catalog on Pinterest in a new tab.</p>
      </div>
      <div className="panel__nav">
        <button className="btn" onClick={() => stepWork(-1)} aria-label="Previous catalog">
          ← Prev
        </button>
        <button className="btn" onClick={() => stepWork(1)} aria-label="Next catalog">
          Next →
        </button>
      </div>
    </aside>
  );
}
