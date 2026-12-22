'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type * as THREE from 'three';
import { LABEL_WIDTH } from '../logic/layout';
import { fadeLabel } from './labelFade';
import { makeLabelTexture } from './textures';

/** Label card beside a work. Fades out while a work is open, and while turned to another work. */
export function WallLabel({
  title,
  line2,
  x,
  y,
  index,
}: {
  title: string;
  line2: string;
  x: number;
  y: number;
  index: number;
}) {
  const map = useMemo(() => makeLabelTexture(title, line2), [title, line2]);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((_s, dt) => fadeLabel(mat.current, index, dt));
  return (
    <mesh position={[x, y, 0.02]}>
      <planeGeometry args={[LABEL_WIDTH, LABEL_WIDTH / 2]} />
      <meshBasicMaterial ref={mat} map={map} transparent />
    </mesh>
  );
}
