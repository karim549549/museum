'use client';

import { useFrame, useLoader } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Work } from '@/shared/content';
import {
  HANG,
  LABEL_GAP,
  LABEL_WIDTH,
  paintingPlacement,
  hangWork,
  paintingSize,
  wallMount,
  type RoomLayout,
} from '../logic/layout';
import { closeWork, getUI, openWork, useUI } from '../store';
import { makePoolTexture, makeShadowTexture } from './textures';
import { isNear } from './labelFade';
import { WallDecal } from './WallDecal';
import { WallLabel } from './WallLabel';

function prepare(t: THREE.Texture) {
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function thumb(image: string) {
  return image.replace('.webp', '-480.webp');
}

/** One work on the wall: cover in a shallow box, soft light pool and shadow, label beside it. */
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
  const [near, setNear] = useState(false);
  const asked = useRef(false);
  // flip state once when the camera first comes close (not every frame)
  useFrame(() => {
    if (!asked.current && isNear(index)) {
      asked.current = true;
      setNear(true);
    }
  });
  const baked = useUI((u) => u.baked);
  const [hi, setHi] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    if (!near || hi) return;
    new THREE.TextureLoader().load(work.image, (t) => setHi(prepare(t)));
  }, [near, hi, work.image]);
  const pool = useMemo(() => makePoolTexture(), []);
  const shadow = useMemo(() => makeShadowTexture(), []);
  const R = layout.radius;
  const labelX = width / 2 + LABEL_GAP + LABEL_WIDTH / 2;
  const label = wallMount(layout, place.angle, labelX, LABEL_WIDTH / 2);

  return (
    <>
      {!baked && (
        <>
          <WallDecal
            radius={R - 0.01}
            angle={place.angle}
            y={HANG + 1.45}
            width={4.2}
            height={3.4}
            map={pool}
            additive
          />
          <WallDecal
            radius={R - 0.015}
            angle={place.angle + 0.05 / R}
            y={HANG - 0.14}
            width={width + 1.0}
            height={height + 1.0}
            map={shadow}
          />
        </>
      )}
      <group position={[place.position.x, 0, place.position.z]} rotation={[0, place.rotationY, 0]}>
        <group position={[0, HANG, 0]}>
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[width + 0.1, height + 0.1, 0.06]} />
            <meshBasicMaterial color="#1f1e1c" />
          </mesh>
          <mesh
            position={[0, 0, 0.062]}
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
      </group>
      <group position={[label.position.x, 0, label.position.z]} rotation={[0, label.rotationY, 0]}>
        <WallLabel
          title={work.title}
          line2={`Catalog ${String(hangWork(layout, index) + 1).padStart(2, '0')}`}
          x={0}
          y={HANG - height / 2 + LABEL_WIDTH / 4}
          index={index}
        />
      </group>
    </>
  );
}
