'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import type { Content } from '@/shared/content';
import { Header } from '@/shared/ui';
import { Grid } from './grid/Grid';
import { START, START_PORTRAIT } from './logic/motion';
import { backFromGrid, getUI, motion, returnToRoom, setUI, startExit, useUI } from './store';
import { WallDoorway } from './grid/WallDoorway';
import { Hints } from './ui/Hints';
import { Loader } from './ui/Loader';
import { MiniMap } from './ui/MiniMap';
import { Panel } from './ui/Panel';
import { RotateHint } from './ui/RotateHint';
import { Spotlight } from './ui/Spotlight';

const GalleryCanvas = dynamic(() => import('./scene/GalleryCanvas'), { ssr: false });

function webgl2Ok() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    return !!gl;
  } catch {
    return false;
  }
}

function decideIntro() {
  const q = new URLSearchParams(location.search).get('intro');
  if (q === '1') return true;
  if (q === '0') return false;
  if (sessionStorage.getItem('museum-intro')) return false;
  const nav = performance.getEntriesByType('navigation')[0] as
    PerformanceNavigationTiming | undefined;
  if (nav?.type === 'back_forward') return false;
  if (document.referrer) {
    try {
      const r = new URL(document.referrer);
      if (r.origin === location.origin || /pinterest\./.test(r.hostname)) return false;
    } catch {}
  }
  return true;
}

export function GalleryScreen({ content }: { content: Content }) {
  const mode = useUI((s) => s.mode);
  const introDone = useUI((s) => s.introDone);
  const leaving = useUI((s) => s.leaving);
  const veil = useUI((s) => s.veil);
  const router = useRouter();

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saved = sessionStorage.getItem('museum-mode');
    const next =
      saved === 'grid' || saved === 'room' ? saved : reduce || !webgl2Ok() ? 'grid' : 'room';
    const final = next === 'room' && !webgl2Ok() ? 'grid' : next;
    if (final === 'room' && getUI().mode === 'pending') {
      motion.pos = motion.target = innerWidth < innerHeight ? START_PORTRAIT : START;
      // after loading the visitor stands back in the wide centre view
      motion.back = motion.backTarget = 1;
      const intro = decideIntro();
      if (intro) sessionStorage.setItem('museum-intro', '1');
      setUI({ mode: 'room', introActive: intro, introDone: !intro });
    } else setUI({ mode: final });
  }, []);

  useEffect(() => {
    document.body.classList.toggle('room-active', mode === 'room');
    return () => document.body.classList.remove('room-active');
  }, [mode]);

  // grid wall: browser Back walks back into the room
  useEffect(() => {
    if (mode !== 'grid') return;
    const onPop = (e: PopStateEvent) => {
      if (!(e.state && e.state.museumGrid)) returnToRoom();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [mode]);

  const toggle = () => {
    if (mode === 'grid') return backFromGrid();
    if (!getUI().ready) {
      sessionStorage.setItem('museum-mode', 'grid');
      return setUI({ mode: 'grid', openIndex: -1, introActive: false, introDone: true });
    }
    startExit();
  };

  const goContact = (e: React.MouseEvent) => {
    if (mode !== 'room') return;
    e.preventDefault();
    motion.leaveStart = performance.now() / 1000;
    setUI({ leaving: true });
    setTimeout(() => router.push('/contact'), 450);
  };

  const showRoom = mode === 'room';
  return (
    <main
      className={`gallery ${leaving ? 'is-leaving' : ''} ${mode === 'grid' ? 'gallery--wall' : ''}`}
    >
      <Header
        title={content.title}
        overlay={showRoom}
        hidden={showRoom && !introDone}
        actions={
          <>
            {mode !== 'pending' && (
              <button className="btn btn--ghost" onClick={toggle}>
                {showRoom ? 'Grid' : 'Back to the room'}
              </button>
            )}
            <a className="btn btn--ghost" href="/contact" onClick={goContact}>
              Contact
            </a>
          </>
        }
      />
      {showRoom ? (
        <GalleryCanvas content={content} />
      ) : (
        <>
          <WallDoorway />
          <Grid works={content.works} title={content.title} subtitle={content.subtitle} />
        </>
      )}
      {showRoom && (
        <>
          <Spotlight />
          <Panel works={content.works} />
          <Hints />
          <MiniMap count={content.works.length} />
          <RotateHint />
        </>
      )}

      {mode !== 'grid' && <Loader title={content.title} />}
      {veil !== 'none' && <div className={`exit-veil exit-veil--${veil}`} aria-hidden />}
      <noscript>
        <style>{'.loader{display:none!important}'}</style>
      </noscript>
    </main>
  );
}
