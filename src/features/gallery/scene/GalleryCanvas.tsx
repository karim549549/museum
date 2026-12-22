'use client';

import { Canvas } from '@react-three/fiber';
import { Suspense, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { Content } from '@/shared/content';
import { attachInput } from '../input';
import { paintingPlacement, paintingSize, hangWork, roomLayout } from '../logic/layout';
import { nearestWork } from '../logic/motion';
import { closeWork, getUI, motion, openWork, publishWorld } from '../store';
import { CameraRig } from './CameraRig';
import { Door } from './Door';
import { Fixtures } from './Fixtures';
import { Painting } from './Painting';
import { RoomSurfaces } from './Room';
import { TitleCard } from './TitleCard';

export default function GalleryCanvas({ content }: { content: Content }) {
  const layout = useMemo(() => roomLayout(content.works.length), [content.works.length]);

  // publish world data synchronously so the rig and input can read it
  useMemo(() => {
    publishWorld(
      layout,
      Array.from({ length: layout.count }, (_, index) => {
        const w = content.works[hangWork(layout, index)];
        const size = paintingSize(w.w, w.h);
        return { index, ...size, inset: paintingPlacement(layout, index, size.width).inset };
      }),
    );
  }, [layout, content.works]);

  useEffect(() => {
    const el = document.getElementById('gallery-canvas')!;
    const detach = attachInput(el);
    const manager = THREE.DefaultLoadingManager;
    manager.onProgress = (_url, loaded, total) => {
      motion.loadProgress = total ? loaded / total : 0;
    };
    return () => {
      detach();
      manager.onProgress = () => {};
      document.body.style.cursor = '';
    };
  }, []);

  const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

  return (
    <div id="gallery-canvas" className="canvas-wrap" tabIndex={-1} aria-label="3D gallery">
      <Canvas
        flat
        shadows="soft"
        dpr={[1, touch ? 1.75 : 2]}
        camera={{ fov: 60, near: 0.1, far: 200, position: [0, 1.6, 0] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          failIfMajorPerformanceCaveat: true,
        }}
        onCreated={({ scene }) => {
          scene.background = new THREE.Color('#d9d6cf');
          scene.fog = new THREE.Fog('#d9d6cf', layout.radius * 2.2, layout.radius * 5);
        }}
        onPointerMissed={() => {
          if (getUI().openIndex >= 0) closeWork();
          else if (Math.abs(motion.look) > 0.6)
            openWork(nearestWork(motion.pos + 0.06, layout.unit, layout.count));
        }}
      >
        <Suspense fallback={null}>
          <RoomSurfaces layout={layout} />
          <TitleCard title={content.title} subtitle={content.subtitle} layout={layout} />
          {Array.from({ length: layout.count }, (_, i) => {
            const w = content.works[hangWork(layout, i)];
            return <Painting key={`${w.slug}-${i}`} work={w} index={i} layout={layout} />;
          })}
          <Fixtures layout={layout} />
          <Door layout={layout} />
          <CameraRig />
        </Suspense>
      </Canvas>
    </div>
  );
}
