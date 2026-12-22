'use client';

import { useEffect, useRef, useState } from 'react';
import type { Work } from '@/shared/content';

export function Lightbox({
  works,
  index,
  onIndex,
}: {
  works: Work[];
  index: number;
  onIndex: (i: number) => void;
}) {
  const [closing, setClosing] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const open = index >= 0;
  const [last, setLast] = useState(0);
  if (open && index !== last) setLast(index);

  const close = () => {
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      onIndex(-1);
    }, 480);
  };

  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const n = works.length;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') onIndex((last + 1) % n);
      if (e.key === 'ArrowLeft') onIndex((last - 1 + n) % n);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, works.length, last]);

  if (!open) return null;
  const w = works[last];
  return (
    <div
      className={`lightbox ${closing ? 'lightbox--out' : ''}`}
      role="dialog"
      aria-label={w.title}
      onClick={close}
    >
      <div className="lightbox__inner" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={w.slug}
          className="lightbox__img"
          src={w.image}
          alt={`Cover of the ${w.title} catalog`}
        />
        <div className="lightbox__meta">
          <h2>{w.title}</h2>
          {w.description ? <p>{w.description}</p> : null}
          <a className="btn btn--primary" href={w.link} target="_blank" rel="noopener">
            View full catalog <span aria-hidden>↗</span>
          </a>
          <div className="lightbox__nav">
            <button
              className="btn"
              onClick={() => onIndex((last - 1 + works.length) % works.length)}
            >
              ← Prev
            </button>
            <button className="btn" onClick={() => onIndex((last + 1) % works.length)}>
              Next →
            </button>
            <button ref={closeBtn} className="btn" onClick={close}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
