'use client';

import { useLoader } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import type { Work } from '@/shared/content';
import {
  HANG,
  LABEL_GAP,
  LABEL_WIDTH,
  paintingPlacement,
  paintingSize,
  type RoomLayout,
} from '../logic/layout';
import { closeWork, getUI, openWork, useUI } from '../store';
import { makePoolTexture, makeShadowTexture } from './textures';
import { WallLabel } from './WallLabel';

function prepare(t: THREE.Texture) {
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function thumb(image: string) {
  return image.replace('.webp', '-480.webp');
}

/** One work on the wall. Local frame: +x to the viewer's right, +z into the room, origin on the wall. */
export function Painting({
  work,
  index,
  layout,
}: {
  work: Work;
  index: number;
  layout: RoomLayout;
}) {
  const { width, height } = paintingSize(work.w, work.h);
  const place = paintingPlacement(layout, index, width);
  const map = prepare(useLoader(THREE.TextureLoader, thumb(work.image)));
  const near = useUI((u) => u.openIndex === index);
  const [hi, setHi] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    if (!near || hi) return;
    new THREE.TextureLoader().load(work.image, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      setHi(t);
    });
  }, [near, hi, work.image]);
  const pool = useMemo(() => makePoolTexture(), []);
  const shadow = useMemo(() => makeShadowTexture(), []);
  const R = layout.radius;
  const wall = {
    x: Math.cos(place.angle) * R,
    z: Math.sin(place.angle) * R,
  };

  return (
    <group position={[wall.x, 0, wall.z]} rotation={[0, place.rotationY, 0]} userData={{ index }}>
      {/* soft pool of light above the work */}
      <mesh position={[0, HANG + 1.55, 0.015]}>
        <planeGeometry args={[5, 3.2]} />
        <meshBasicMaterial
          map={pool}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
        />
      </mesh>
      {/* soft shadow behind the work */}
      <mesh position={[0.06, HANG - 0.14, 0.02]}>
        <planeGeometry args={[width + 1.1, height + 1.1]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} />
      </mesh>
      {/* shallow box + cover */}
      <group position={[0, HANG, place.inset]}>
        <mesh position={[0, 0, 0.03]}>
          <boxGeometry args={[width + 0.1, height + 0.1, 0.06]} />
          <meshBasicMaterial color="#1f1e1c" />
        </mesh>
        <mesh
          position={[0, 0, 0.062]}
          userData={{ work: index }}
          onClick={(e) => {
            if (e.delta >= 8) return;
            e.stopPropagation();
            if (getUI().openIndex === index) closeWork();
            else openWork(index);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = getUI().openIndex === index ? 'zoom-in' : 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
          }}
        >
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={hi ?? map} />
        </mesh>
      </group>
      <WallLabel
        title={work.title}
        line2={`Catalog ${String(index + 1).padStart(2, '0')}`}
        x={width / 2 + LABEL_GAP + LABEL_WIDTH / 2}
        y={HANG - height / 2 + LABEL_WIDTH / 4}
      />
    </group>
  );
}
