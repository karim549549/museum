'use client';

import { useMemo } from 'react';
import { LABEL_WIDTH } from '../logic/layout';
import { useUI } from '../store';
import { makeLabelTexture } from './textures';

export function WallLabel({
  title,
  line2,
  x,
  y,
  opacityRef,
}: {
  title: string;
  line2: string;
  x: number;
  y: number;
  opacityRef?: React.Ref<import('three').MeshBasicMaterial>;
}) {
  const hidden = useUI((u) => u.openIndex >= 0);
  const map = useMemo(() => makeLabelTexture(title, line2), [title, line2]);
  return (
    <mesh position={[x, y, 0.02]}>
      <planeGeometry args={[LABEL_WIDTH, LABEL_WIDTH / 2]} />
      <meshBasicMaterial ref={opacityRef} map={map} transparent opacity={hidden ? 0 : 1} />
    </mesh>
  );
}
