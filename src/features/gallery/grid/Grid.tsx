'use client';

import { useState } from 'react';
import type { Work } from '@/shared/content';
import { Lightbox } from './Lightbox';

export function thumbOf(image: string) {
  return image.replace('.webp', '-480.webp');
}

export function Grid({
  works,
  title,
  subtitle,
}: {
  works: Work[];
  title: string;
  subtitle: string;
}) {
  const [open, setOpen] = useState(-1);
  return (
    <section className="grid-view" aria-label="Catalogs">
      <div className="grid-view__intro">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <ul className="grid">
        {works.map((w, i) => (
          <li key={w.slug} className="card" style={{ ['--i' as string]: i }}>
            <button
              type="button"
              className="card__img"
              onClick={() => setOpen(i)}
              aria-label={`Preview ${w.title}`}
              style={{ aspectRatio: `${w.w} / ${w.h}` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumbOf(w.image)} alt={`Cover of the ${w.title} catalog`} loading="lazy" />
            </button>
            <div className="card__meta">
              <h2>{w.title}</h2>
              {w.description ? <p>{w.description}</p> : null}
              <a href={w.link} target="_blank" rel="noopener">
                View full catalog <span aria-hidden>↗</span>
              </a>
            </div>
          </li>
        ))}
      </ul>
      <Lightbox works={works} index={open} onIndex={setOpen} />
    </section>
  );
}
